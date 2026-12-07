import type { HandSample } from '../core/types';
import { OneEuroFilter } from './OneEuroFilter';

/**
 * Mão virtual: o ponteiro do mouse dirigindo a mesma HandSample que a webcam
 * produziria. Existe para que a experiência inteira funcione sem permissão de
 * câmera, sem modelo e sem GPU — útil para desenvolver, para quem recusou a
 * câmera e para apresentações em máquina emprestada.
 *
 * Mapeamento: posição = ponteiro, botão esquerdo pressionado = punho fechado,
 * roda = profundidade. Passa pelo mesmo OneEuroFilter do caminho real, então o
 * campo não percebe a diferença de fonte — só a de precisão.
 */

/** mesma meia-extensão de mundo usada pelo GestureAnalyzer */
const WORLD_HALF_WIDTH = 3.6;
const WORLD_HALF_HEIGHT = 2.7;
const WORLD_HALF_DEPTH = 2.2;
const REFERENCE_ASPECT = 16 / 9;
const ASPECT_MIN = 0.6;
const ASPECT_MAX = 1.4;

/** abertura alvo: mão relaxada por padrão, punho enquanto o botão está baixo */
const OPEN_TARGET = 0.92;
const FIST_TARGET = 0.1;
/** cada notch da roda move 0.35 no eixo z, limitado ao volume útil */
const Z_STEP = 0.35;

const SPEED_FULL = 4.5;
const SPEED_TAU = 0.05;
const STILL_LO = 0.03;
const STILL_HI = 0.35;
const STILL_RISE_TAU = 0.6;
const STILL_FALL_TAU = 0.12;

const MAX_STEP = 0.1;

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

export class VirtualHand {
  private readonly target: HTMLElement;
  private readonly sample: HandSample = {
    detected: true,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    speed: 0,
    openness: OPEN_TARGET,
    pinch: OPEN_TARGET,
    spread: OPEN_TARGET,
    stillness: 1,
    handedness: 'Unknown',
  };

  private readonly filterX = new OneEuroFilter({ minCutoff: 1.4, beta: 0.5 });
  private readonly filterY = new OneEuroFilter({ minCutoff: 1.4, beta: 0.5 });
  private readonly filterZ = new OneEuroFilter({ minCutoff: 1.2, beta: 0.3 });
  private readonly filterOpenness = new OneEuroFilter({ minCutoff: 1.8, beta: 0.4 });
  private readonly filterPinch = new OneEuroFilter({ minCutoff: 1.8, beta: 0.4 });
  private readonly filterSpread = new OneEuroFilter({ minCutoff: 1.4, beta: 0.4 });

  /** retângulo do alvo, medido fora do loop para não forçar layout por quadro */
  private readonly bounds = { left: 0, top: 0, width: 1, height: 1 };

  private attached = false;
  private pressed = false;
  /** ponteiro normalizado 0..1 dentro do alvo */
  private pointerX = 0.5;
  private pointerY = 0.5;
  private zTarget = 0;

  private prevX = 0;
  private prevY = 0;
  private prevZ = 0;
  private primed = false;
  private vx = 0;
  private vy = 0;
  private vz = 0;
  private stillness = 1;

  constructor(target: HTMLElement) {
    this.target = target;
  }

  attach(): void {
    if (this.attached) return;
    this.attached = true;
    this.measure();
    this.target.addEventListener('pointermove', this.onPointerMove);
    this.target.addEventListener('pointerdown', this.onPointerDown);
    // wheel passivo: o ouvinte não bloqueia a rolagem nem o gesto de pinça
    this.target.addEventListener('wheel', this.onWheel, { passive: true });
    // soltar o botão fora do alvo (ou perder o foco) também abre a mão
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    window.addEventListener('blur', this.onRelease);
    window.addEventListener('resize', this.measure);
  }

  detach(): void {
    if (!this.attached) return;
    this.attached = false;
    this.pressed = false;
    this.target.removeEventListener('pointermove', this.onPointerMove);
    this.target.removeEventListener('pointerdown', this.onPointerDown);
    this.target.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    window.removeEventListener('blur', this.onRelease);
    window.removeEventListener('resize', this.measure);
  }

  update(dt: number): HandSample {
    const step = dt > 0 ? Math.min(dt, MAX_STEP) : 1 / 60;

    const viewAspect = this.bounds.height > 0 ? this.bounds.width / this.bounds.height : 1;
    const aspect = clamp(viewAspect / REFERENCE_ASPECT, ASPECT_MIN, ASPECT_MAX);

    // mouse não vem de câmera espelhada: direita do ponteiro = direita do mundo
    const worldX = (this.pointerX - 0.5) * 2 * WORLD_HALF_WIDTH * aspect;
    const worldY = (0.5 - this.pointerY) * 2 * WORLD_HALF_HEIGHT;
    const worldZ = this.zTarget;

    const alpha = 1 - Math.exp(-step / SPEED_TAU);
    const instanceVx = this.primed ? (worldX - this.prevX) / step : 0;
    const instanceVy = this.primed ? (worldY - this.prevY) / step : 0;
    const instanceVz = this.primed ? (worldZ - this.prevZ) / step : 0;
    this.vx += alpha * (instanceVx - this.vx);
    this.vy += alpha * (instanceVy - this.vy);
    this.vz += alpha * (instanceVz - this.vz);
    this.prevX = worldX;
    this.prevY = worldY;
    this.prevZ = worldZ;
    this.primed = true;

    const speed = clamp(Math.hypot(this.vx, this.vy, this.vz) / SPEED_FULL, 0, 1);
    const stillTarget = 1 - smoothstep(STILL_LO, STILL_HI, speed);
    const tau = stillTarget > this.stillness ? STILL_RISE_TAU : STILL_FALL_TAU;
    this.stillness += (stillTarget - this.stillness) * (1 - Math.exp(-step / tau));
    this.stillness = clamp(this.stillness, 0, 1);

    // a mão muda de estado por degrau; o filtro transforma o degrau em gesto
    const opennessTarget = this.pressed ? FIST_TARGET : OPEN_TARGET;
    const openness = this.filterOpenness.filter(opennessTarget, step);

    const sample = this.sample;
    sample.detected = true; // sem câmera, mas há uma mão: o sistema não deve se apagar
    sample.x = this.filterX.filter(worldX, step);
    sample.y = this.filterY.filter(worldY, step);
    sample.z = this.filterZ.filter(worldZ, step);
    sample.vx = this.vx;
    sample.vy = this.vy;
    sample.vz = this.vz;
    sample.speed = speed;
    sample.openness = clamp(openness, 0, 1);
    // mão aberta afasta polegar e indicador; punho os encosta — usa a mesma
    // abertura como estimativa, já suavizada pelo seu próprio filtro
    sample.pinch = clamp(this.filterPinch.filter(opennessTarget, step), 0, 1);
    sample.spread = clamp(this.filterSpread.filter(opennessTarget * 0.9, step), 0, 1);
    sample.stillness = this.stillness;
    sample.handedness = 'Unknown';

    return sample;
  }

  private measure = (): void => {
    const rect = this.target.getBoundingClientRect();
    this.bounds.left = rect.left;
    this.bounds.top = rect.top;
    this.bounds.width = rect.width > 0 ? rect.width : 1;
    this.bounds.height = rect.height > 0 ? rect.height : 1;
  };

  private onPointerMove = (event: PointerEvent): void => {
    const { left, top, width, height } = this.bounds;
    this.pointerX = clamp((event.clientX - left) / width, 0, 1);
    this.pointerY = clamp((event.clientY - top) / height, 0, 1);
  };

  private onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    this.pressed = true;
  };

  private onPointerUp = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    this.pressed = false;
  };

  private onRelease = (): void => {
    this.pressed = false;
  };

  private onWheel = (event: WheelEvent): void => {
    // deltaY positivo = rolar para longe: empurra a mão para o fundo (+z)
    const direction = event.deltaY > 0 ? 1 : event.deltaY < 0 ? -1 : 0;
    this.zTarget = clamp(this.zTarget + direction * Z_STEP, -WORLD_HALF_DEPTH, WORLD_HALF_DEPTH);
  };
}
