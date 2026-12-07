import { DEFAULT_FIELD, type FieldParams, type HandSample } from '../core/types';
import { FlowField } from './FlowField';

/**
 * ForceField é o dono do campo de forças.
 *
 * Ele existe para separar duas coisas que mudam em escalas de tempo diferentes:
 *
 *  1. as forças que o usuário *escolhe* (presets de modo, slider de intensidade)
 *     chegam como alvos e são perseguidas com interpolação exponencial — nunca
 *     um salto, porque um salto de força faz o enxame inteiro estalar na tela;
 *  2. as forças que os *gestos* modulam mudam a cada frame e precisam reagir
 *     rápido, então são calculadas no correntes, não interpoladas.
 *
 * Depois de `update()`, todos os números que o loop de partículas precisa já
 * estão prontos como campos públicos deste objeto: o ParticleEngine lê cada um
 * para uma variável local uma única vez por frame, em vez de consultar
 * `params.*` por partícula.
 */

/** Constante de tempo das forças de gesto: 0.5 s para ~63% do caminho. */
const TAU_GAIN = 0.5;

/** Constante de tempo da forma: atrito, teto de velocidade e raio mudam devagar. */
const TAU_SHAPE = 1.2;

/** Maior passo aceito no lerp: uma aba em background não pode causar um salto. */
const MAX_DT = 0.1;

/** Resolução da grade do flow field (lado do cubo). */
const FLOW_SIZE = 8;

/** Teto de segurança do atrito: abaixo disso a simulação vira gelatina parada. */
const MIN_DAMPING = 0.5;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function approach(current: number, target: number, alpha: number): number {
  return current + (target - current) * alpha;
}

export class ForceField {
  /** Valores correntes; mutados in place todo frame (nunca substituídos). */
  readonly params: FieldParams;
  /** Valores desejados; escritos por setTargets(). */
  readonly target: FieldParams;

  // Ganhos efetivos pós-gesto. Públicos porque o ParticleEngine os copia para
  // locais antes do loop: um acesso por frame, não um por partícula.
  attractGain = DEFAULT_FIELD.attract;
  repelGain = DEFAULT_FIELD.repel;
  vortexGain = DEFAULT_FIELD.vortex;
  flowGain = DEFAULT_FIELD.flow;
  radialGain = DEFAULT_FIELD.radial;
  dampingFactor = DEFAULT_FIELD.damping;
  maxSpeed = DEFAULT_FIELD.maxSpeed;
  containmentGain = DEFAULT_FIELD.containment;
  radius = DEFAULT_FIELD.radius;

  /**
   * Compressão global do campo, 0 (aberto) .. 1 (punho comprimido).
   *
   * Não é uma força por partícula: é uma escala radial aplicada no vertex
   * shader. A razão é física. Um atrator pontual somado a atrito sempre
   * termina em r = 0 — testei: as 18k partículas viravam um único pixel.
   * Nenhum sistema amortecido sustenta órbita. Comprimindo a nuvem inteira, a
   * topologia (braços, densidade relativa) sobrevive intacta e o punho vira
   * um gesto de escala, que é o que a mão realmente parece fazer.
   */
  compression = 0;

  /** Rotação acumulada do campo em radianos (vórtice como pose, não como força). */
  swirl = 0;

  /** 0..1 energia global do quadro; o ParticleEngine usa para a difusão. */
  activity = 0;

  private compressionVel = 0;
  private readonly flow = new FlowField(FLOW_SIZE);
  private time = 0;

  constructor() {
    // Cópias independentes: params (correntes) nunca deve ser o mesmo objeto que
    // target, ou a interpolação ficaria sem alvo. Também nunca aliasa
    // MODES[...].params, que é um preset compartilhado e não pode ser mutado.
    this.params = { ...DEFAULT_FIELD };
    this.target = { ...DEFAULT_FIELD };
  }

  /**
   * Define os alvos. Chamado na troca de modo ou de intensidade — não por frame.
   * Copia campo por campo para dentro do objeto existente: nenhum objeto novo
   * entra no caminho da animação.
   */
  setTargets(p: FieldParams): void {
    const t = this.target;
    t.attract = p.attract;
    t.repel = p.repel;
    t.vortex = p.vortex;
    t.flow = p.flow;
    t.radial = p.radial;
    t.damping = p.damping;
    t.maxSpeed = p.maxSpeed;
    t.containment = p.containment;
    t.radius = p.radius;
  }

  /**
   * Avança o campo um frame.
   *
   * `hand` é lido só para os gestos contínuos (openness, speed); a posição da mão
   * é consumida pelo ParticleEngine, que também guarda a última posição válida.
   * `breath` é 0..1 do ciclo respiratório, `activity` é 0..1 de movimento global.
   */
  update(dt: number, hand: HandSample, breath: number, activity: number): void {
    // Passo limitado: depois de um stall (troca de aba, GC), um dt enorme
    // atravessaria o alvo inteiro e o lerp deixaria de ser suave.
    const h = dt > 0 ? (dt < MAX_DT ? dt : MAX_DT) : 0;

    // Lerp exponencial independente de framerate: a fração é derivada de dt, não
    // fixa, então 30 fps e 120 fps chegam ao mesmo valor no mesmo tempo real.
    const alphaGain = 1 - Math.exp(-h / TAU_GAIN);
    const alphaShape = 1 - Math.exp(-h / TAU_SHAPE);

    const p = this.params;
    const t = this.target;

    p.attract = approach(p.attract, t.attract, alphaGain);
    p.repel = approach(p.repel, t.repel, alphaGain);
    p.vortex = approach(p.vortex, t.vortex, alphaGain);
    p.flow = approach(p.flow, t.flow, alphaGain);
    p.radial = approach(p.radial, t.radial, alphaGain);
    p.containment = approach(p.containment, t.containment, alphaGain);

    // Forma do enxame: mudar devagar evita que o volume inteiro respingue.
    p.damping = approach(p.damping, t.damping, alphaShape);
    p.maxSpeed = approach(p.maxSpeed, t.maxSpeed, alphaShape);
    p.radius = approach(p.radius, t.radius, alphaShape);

    const open = clamp01(hand.openness);
    const act = clamp01(activity);
    const br = clamp01(breath);

    // A mão é uma pinça assimétrica, não um botão liga/desliga: a abertura
    // fechada é elevada ao quadrado para que só o punho de verdade ligue o
    // atrator. No meio do caminho (mão semiaberta) o campo fica em suspensão,
    // que é o estado onde a experiência é mais interessante.
    const closed = 1 - open;
    this.attractGain = p.attract * (0.05 + 0.95 * closed * closed);
    this.repelGain = p.repel * (0.06 + 0.94 * open * open);

    this.vortexGain = p.vortex;

    // Respiração centrada em 0.5: inspiração empurra para fora, expiração puxa
    // para dentro. Antes era sempre positiva, o que transformava a respiração
    // numa pulsação de mão única (expirava e não voltava).
    //
    // A amplitude é deliberadamente baixa: o termo radial age em TODAS as
    // partículas ao mesmo tempo, então ele é o parámetro mais poderoso do
    // sistema. Com 1.5 o ciclo sozinho movia o enxame 2 unidades e a respiração
    // engolia o gesto. A 0.55 ela modula o volume sem comandar.
    this.radialGain = p.radial + (br - 0.5) * 0.55;
    this.flowGain = p.flow * (0.3 + 1.3 * act) + br * 0.35;

    this.dampingFactor = p.damping < MIN_DAMPING ? MIN_DAMPING : p.damping > 1 ? 1 : p.damping;
    this.maxSpeed = p.maxSpeed;
    this.containmentGain = p.containment;
    this.radius = p.radius;

    // Compressão com mola criticamente amortecida: o punho não salta de 0 a 1,
    // ele fecha como um músculo. `h` entra em todo lugar para o comportamento
    // ser o mesmo a 30 ou 120 fps.
    // `attract` deixou de ser uma força por partícula (ver ParticleEngine): agora
    // ele define a PROFUNDIDADE da compressão. Um preset "convergente" comprime
    // mais fundo, um "expansivo" comprime pouco — a intenção do preset sobrevive
    // mesmo com a física diferente.
    const depth = p.attract / 5.6;
    const compressTarget = closed * closed * (depth < 0.4 ? 0.4 : depth > 1.3 ? 1.3 : depth);
    const omega = 7;
    this.compressionVel += (compressTarget - this.compression) * omega * omega * h;
    this.compressionVel *= Math.exp(-2 * omega * h);
    this.compression += this.compressionVel * h;
    if (this.compression < 0) {
      this.compression = 0;
      this.compressionVel = 0;
    } else if (this.compression > 1.06) {
      this.compression = 1.06;
      this.compressionVel = 0;
    }

    // O giro é ângulo, não torque: integrar a taxa não perde energia e nunca
    // colapsa. Gesto rápido acelera o campo; parado, ele deriva devagar.
    this.swirl += h * (0.09 + p.vortex * 0.22 + act * 1.1);
    this.activity = act;

    // Uma atualização por frame; o FlowField decide internamente se a grade
    // precisa ser recalculada (intervalo de ~140 ms).
    this.time += h;
    this.flow.update(this.time, p.flow);
  }

  /** Delegação: o flow field é detalhe interno, a interface é o campo completo. */
  sampleFlow(x: number, y: number, z: number, out: Float32Array): void {
    this.flow.sample(x, y, z, out);
  }
}
