import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import type { HandSample } from '../core/types';
import { OneEuroFilter } from './OneEuroFilter';

/**
 * Converte landmarks brutos em uma leitura CONTÍNUA da mão.
 *
 * Nada aqui classifica gesto: punho e mão aberta são os extremos de uma
 * grandeza contínua (`openness`), não rótulos. Isso é o que permite o campo
 * reagir a gradações — uma mão meio fechada meia atrai — e evita o
 * "pisca-pisca" de classificadores binários no limiar.
 *
 * Ordem do pipeline, que importa:
 *   1. filtra cada landmark (xyz) — filtro antes das métricas, senão o ruído
 *      de cada ponta contamina abertura e pinch;
 *   2. deriva métricas escalares das posições FILTRADAS;
 *   3. mapeia a palma para o espaço de mundo do Three.js;
 *   4. deriva velocidade da posição filtrada, não da crua.
 *
 * Zero alocação por quadro: um único HandSample mutado no lugar, buffers
 * reaproveitados. Chamado ~60x/s, alocar aqui é lixo garantido.
 */

const LANDMARK_COUNT = 21;
/** 0 punho, 5/9/13/17 bases dos dedos: a palma é a média destes */
const PALM_IDS: readonly number[] = [0, 5, 9, 13, 17];
const WRIST = 0;
const MIDDLE_MCP = 9;
const THUMB_TIP = 4;
const INDEX_TIP = 8;
/** pontas dos quatro dedos (sem o polegar) */
const TIP_IDS: readonly number[] = [8, 12, 16, 20];
const TIP_COUNT = TIP_IDS.length;
const TWO_PI = Math.PI * 2;

/** faixa real medida em mãos adultas: punho ~0.45, aberta ~1.2 */
const OPENNESS_LO = 0.55;
const OPENNESS_HI = 1.15;
/** distância polegar-indicador (em escalas de palma): encostados .. afastados */
const PINCH_LO = 0.15;
const PINCH_HI = 0.85;
/** arco angular ocupado pelas quatro pontas: colados .. esparramados (rad) */
const SPREAD_ARC_LO = 0.35;
const SPREAD_ARC_HI = 1.7;
/**
 * Com o punho fechado as pontas caem quase sobre a palma e a direção de cada
 * uma vira ruído puro. O gate abaixo desliga o spread justamente aí, em vez de
 * deixar um valor aleatório poluir o campo.
 */
const SPREAD_TRUST_LO = 0.45;
const SPREAD_TRUST_HI = 0.85;

/** meia-extensão do volume de mundo em que a mão pode atuar */
const WORLD_HALF_WIDTH = 3.6;
const WORLD_HALF_HEIGHT = 2.7;
const WORLD_HALF_DEPTH = 2.2;
/** escala dist(0,9) 0.07 = mão no fundo (+z), 0.26 = mão na frente (-z) */
const SCALE_FAR = 0.07;
const SCALE_NEAR = 0.26;
/** aspecto de referência: telas mais largas ganham mais curso horizontal */
const REFERENCE_ASPECT = 16 / 9;
const ASPECT_MIN = 0.6;
const ASPECT_MAX = 1.4;

/** velocidade (u/s) que satura a métrica normalizada */
const SPEED_FULL = 4.5;
/** constante de tempo da EMA sobre a velocidade instantânea */
const SPEED_TAU = 0.05;
const STILL_LO = 0.03;
const STILL_HI = 0.35;
/** a calma sobe devagar (precisa ser calma de verdade) e cai na hora */
const STILL_RISE_TAU = 0.6;
const STILL_FALL_TAU = 0.12;
/** ao perder a mão a velocidade morre rápido, mas não instantaneamente */
const SPEED_DECAY_TAU = 0.15;

/** passo máximo aceito: um hitch de 1s não pode virar um salto de 4 unidades */
const MAX_STEP = 0.1;

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

export class GestureAnalyzer {
  private sensitivity = 1;

  private readonly sample: HandSample = {
    detected: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    speed: 0,
    openness: 0.5,
    pinch: 0.5,
    spread: 0.5,
    stillness: 1,
    // handedness não faz parte da entrada de update(): fica neutro por contrato
    handedness: 'Unknown',
  };

  /** 21 landmarks * 3 eixos */
  private readonly landmarkFilters: OneEuroFilter[] = [];
  private readonly opennessFilter = new OneEuroFilter({ minCutoff: 1.8, beta: 0.4 });
  private readonly pinchFilter = new OneEuroFilter({ minCutoff: 1.8, beta: 0.4 });
  private readonly spreadFilter = new OneEuroFilter({ minCutoff: 1.4, beta: 0.4 });
  private readonly scaleFilter = new OneEuroFilter({ minCutoff: 1, beta: 0.2 });

  /** posições filtradas, xyz intercalados; reusado a cada quadro */
  private readonly points = new Float64Array(LANDMARK_COUNT * 3);
  /** ângulos das pontas, buffer de ordenação; reusado a cada quadro */
  private readonly tipAngles = new Float64Array(TIP_COUNT);

  private prevX = 0;
  private prevY = 0;
  private prevZ = 0;
  private primed = false;
  private vx = 0;
  private vy = 0;
  private vz = 0;
  private stillness = 1;

  constructor(opts: { sensitivity?: number } = {}) {
    if (opts.sensitivity !== undefined) this.setSensitivity(opts.sensitivity);
    for (let i = 0; i < LANDMARK_COUNT * 3; i++) {
      this.landmarkFilters.push(new OneEuroFilter({ minCutoff: 1.4, beta: 0.5 }));
    }
  }

  /** 0.5..2.0; abre ou comprime a abertura antes do clamp */
  setSensitivity(v: number): void {
    this.sensitivity = clamp(v, 0.5, 2);
  }

  update(landmarks: NormalizedLandmark[][] | null, dt: number, viewAspect: number): HandSample {
    const step = dt > 0 ? Math.min(dt, MAX_STEP) : 1 / 60;
    const hand = landmarks && landmarks.length > 0 ? landmarks[0] : null;

    if (hand === null || hand.length < LANDMARK_COUNT) return this.release(step);

    const first = !this.sample.detected;
    const points = this.points;

    // 1. filtro geométrico: tudo o que vem depois lê só estas posições
    for (let i = 0; i < LANDMARK_COUNT; i++) {
      const lm = hand[i];
      const base = i * 3;
      const fx = this.landmarkFilters[base];
      const fy = this.landmarkFilters[base + 1];
      const fz = this.landmarkFilters[base + 2];
      if (first) {
        // mão (re)aparece: ancora no valor bruto, sem deslizar da posição antiga
        fx.reset(lm.x);
        fy.reset(lm.y);
        fz.reset(lm.z);
        points[base] = lm.x;
        points[base + 1] = lm.y;
        points[base + 2] = lm.z;
      } else {
        points[base] = fx.filter(lm.x, step);
        points[base + 1] = fy.filter(lm.y, step);
        points[base + 2] = fz.filter(lm.z, step);
      }
    }

    // 2. métricas derivadas da palma e da escala da mão
    let palmX = 0;
    let palmY = 0;
    for (let k = 0; k < PALM_IDS.length; k++) {
      const base = PALM_IDS[k] * 3;
      palmX += points[base];
      palmY += points[base + 1];
    }
    palmX /= PALM_IDS.length;
    palmY /= PALM_IDS.length;

    const wristX = points[WRIST * 3];
    const wristY = points[WRIST * 3 + 1];
    const mcpX = points[MIDDLE_MCP * 3];
    const mcpY = points[MIDDLE_MCP * 3 + 1];
    const rawScale = Math.hypot(mcpX - wristX, mcpY - wristY);

    // escala degenerada (ou NaN, mão saindo do quadro) contamina tudo depois: perda
    if (!(rawScale >= 1e-4)) return this.release(step);

    if (first) this.scaleFilter.reset(rawScale);
    const scale = this.scaleFilter.filter(rawScale, step);

    let tipReach = 0;
    for (let k = 0; k < TIP_COUNT; k++) {
      const base = TIP_IDS[k] * 3;
      tipReach += Math.hypot(points[base] - palmX, points[base + 1] - palmY) / rawScale;
    }
    const rawOpenness = tipReach / TIP_COUNT;

    const opennessTarget = smoothstep(OPENNESS_LO, OPENNESS_HI, rawOpenness * this.sensitivity);
    const openness = this.opennessFilter.filter(opennessTarget, step);

    const thumbX = points[THUMB_TIP * 3];
    const thumbY = points[THUMB_TIP * 3 + 1];
    const indexX = points[INDEX_TIP * 3];
    const indexY = points[INDEX_TIP * 3 + 1];
    const pinchTarget = smoothstep(PINCH_LO, PINCH_HI, Math.hypot(indexX - thumbX, indexY - thumbY) / rawScale);
    const pinch = this.pinchFilter.filter(pinchTarget, step);

    // 3. dispersão angular das pontas em torno da palma: o arco que elas
    // ocupam depois de remover o maior vazio entre duas vizinhas
    const angles = this.tipAngles;
    for (let k = 0; k < TIP_COUNT; k++) {
      const base = TIP_IDS[k] * 3;
      angles[k] = Math.atan2(points[base + 1] - palmY, points[base] - palmX);
    }
    for (let i = 1; i < TIP_COUNT; i++) {
      const value = angles[i];
      let j = i - 1;
      while (j >= 0 && angles[j] > value) {
        angles[j + 1] = angles[j];
        j--;
      }
      angles[j + 1] = value;
    }
    let maxGap = TWO_PI - (angles[TIP_COUNT - 1] - angles[0]); // vazio que cruza -pi/pi
    for (let i = 1; i < TIP_COUNT; i++) {
      const gap = angles[i] - angles[i - 1];
      if (gap > maxGap) maxGap = gap;
    }
    const arc = TWO_PI - maxGap;
    const spreadTarget =
      smoothstep(SPREAD_ARC_LO, SPREAD_ARC_HI, arc) * smoothstep(SPREAD_TRUST_LO, SPREAD_TRUST_HI, rawOpenness);
    const spread = this.spreadFilter.filter(spreadTarget, step);

    // 4. mundo: câmera espelhada, então x inverte; aspecto compensa recortes
    const aspect =
      viewAspect > 0 && Number.isFinite(viewAspect)
        ? clamp(viewAspect / REFERENCE_ASPECT, ASPECT_MIN, ASPECT_MAX)
        : 1;
    const worldX = (0.5 - palmX) * 2 * WORLD_HALF_WIDTH * aspect;
    const worldY = (0.5 - palmY) * 2 * WORLD_HALF_HEIGHT;
    const depth = clamp((scale - SCALE_FAR) / (SCALE_NEAR - SCALE_FAR), 0, 1);
    const worldZ = WORLD_HALF_DEPTH - 2 * WORLD_HALF_DEPTH * depth;

    // 5. velocidade da posição já filtrada — sobre a crua ela seria só ruído
    const instanceVx = this.primed ? (worldX - this.prevX) / step : 0;
    const instanceVy = this.primed ? (worldY - this.prevY) / step : 0;
    const instanceVz = this.primed ? (worldZ - this.prevZ) / step : 0;
    const alpha = 1 - Math.exp(-step / SPEED_TAU);
    this.vx += alpha * (instanceVx - this.vx);
    this.vy += alpha * (instanceVy - this.vy);
    this.vz += alpha * (instanceVz - this.vz);
    this.prevX = worldX;
    this.prevY = worldY;
    this.prevZ = worldZ;
    this.primed = true;

    const speed = clamp(Math.hypot(this.vx, this.vy, this.vz) / SPEED_FULL, 0, 1);
    this.smoothStillness(speed, step);

    const sample = this.sample;
    sample.detected = true;
    sample.x = worldX;
    sample.y = worldY;
    sample.z = worldZ;
    sample.vx = this.vx;
    sample.vy = this.vy;
    sample.vz = this.vz;
    sample.speed = speed;
    sample.openness = clamp(openness, 0, 1);
    sample.pinch = clamp(pinch, 0, 1);
    sample.spread = clamp(spread, 0, 1);
    sample.stillness = this.stillness;
    sample.handedness = 'Unknown';

    return sample;
  }

  /**
   * Sem mão no quadro: o gesto fica congelado (a última abertura/pinça é a
   * melhor estimativa) mas a velocidade morre suave, para o campo desacelerar
   * em vez de dar um tranco. Mesmo objeto, zero alocação.
   */
  private release(step: number): HandSample {
    const sample = this.sample;
    sample.detected = false;

    const decay = 1 - Math.exp(-step / SPEED_DECAY_TAU);
    this.vx -= this.vx * decay;
    this.vy -= this.vy * decay;
    this.vz -= this.vz * decay;

    sample.vx = this.vx;
    sample.vy = this.vy;
    sample.vz = this.vz;
    const speed = clamp(Math.hypot(this.vx, this.vy, this.vz) / SPEED_FULL, 0, 1);
    sample.speed = speed;
    this.smoothStillness(speed, step);
    sample.stillness = this.stillness;

    // sem mão não existe delta: quando ela voltar, a velocidade recomeça em 0
    this.primed = false;

    return sample;
  }

  private smoothStillness(speed: number, step: number): void {
    const target = 1 - smoothstep(STILL_LO, STILL_HI, speed);
    const tau = target > this.stillness ? STILL_RISE_TAU : STILL_FALL_TAU;
    this.stillness += (target - this.stillness) * (1 - Math.exp(-step / tau));
    this.stillness = clamp(this.stillness, 0, 1);
  }
}
