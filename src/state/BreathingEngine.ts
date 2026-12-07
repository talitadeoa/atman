import type { BreathConfig } from '../core/types';

export type BreathPhase = 'inhale' | 'holdTop' | 'exhale' | 'holdBottom';

/** Ordem do ciclo: inspira, segura cheio, expira, segura vazio. */
const PHASES: readonly BreathPhase[] = ['inhale', 'holdTop', 'exhale', 'holdBottom'];

/** Piso de 1 ms por fase: o relógio nunca divide por zero nem fica preso. */
const MIN_DURATION = 0.001;

/**
 * Curva canônica da respiração: derivada zero nas duas pontas.
 * É o que faz o ar "chegar devagar" no topo e na base em vez de bater na parede
 * como faria uma rampa linear ou uma senoide de velocidade máxima nas pontas.
 */
function easeInOutSine(t: number): number {
  return 0.5 - 0.5 * Math.cos(Math.PI * t);
}

/** Duração válida em segundos; entradas inválidas caem no piso. */
function seconds(v: number): number {
  return Number.isFinite(v) && v > MIN_DURATION ? v : MIN_DURATION;
}

function sanitize(cfg: BreathConfig): BreathConfig {
  return {
    inhale: seconds(cfg.inhale),
    holdTop: seconds(cfg.holdTop),
    exhale: seconds(cfg.exhale),
    holdBottom: seconds(cfg.holdBottom),
  };
}

/**
 * Relógio do ciclo respiratório — a fonte de tempo da peça inteira.
 *
 * O valor não é uma senoide: inspiração e expiração usam easeInOutSine e as
 * pausas são platôs exatos em 1 e 0, porque um corpo real não inverte o sentido
 * no pico do movimento. O estado guardado é mínimo (fase + tempo dentro dela);
 * o valor 0..1 é sempre *derivado* disso, nunca integrado passo a passo. Essa
 * escolha é o que garante o requisito central: trocar uma duração no meio do
 * ciclo reescala a fase atual sem que o valor salte.
 */
export class BreathingEngine {
  private cfg: BreathConfig;
  private index = 0;
  private elapsed = 0;

  constructor(cfg: BreathConfig) {
    this.cfg = sanitize(cfg);
  }

  /**
   * Troca as durações sem reiniciar o ciclo.
   *
   * O progresso dentro da fase atual é preservado em fração (0..1), então o
   * valor contínuo continua exatamente o mesmo instante depois da troca — só a
   * velocidade da fase muda. Trocar o modo no meio de uma inspiração não faz o
   * campo (nem o áudio) pular.
   */
  configure(cfg: BreathConfig): void {
    const previous = this.phaseDuration(this.index);
    const progress = this.elapsed / previous;
    this.cfg = sanitize(cfg);
    this.elapsed = progress * this.phaseDuration(this.index);
  }

  update(dt: number): void {
    if (!Number.isFinite(dt) || dt <= 0) return;

    // Avançar ciclos inteiros devolve o mesmo ponto do ciclo, então descartá-los
    // é exato — e evita um laço enorme quando a aba volta depois de minutos.
    let remaining = dt <= this.cycleDuration ? dt : dt % this.cycleDuration;

    while (remaining > 0) {
      const room = this.phaseDuration(this.index) - this.elapsed;
      if (room <= 0) {
        this.elapsed = 0;
        this.advance();
        continue;
      }
      if (remaining < room) {
        this.elapsed += remaining;
        return;
      }
      remaining -= room;
      this.elapsed = 0;
      this.advance();
    }
  }

  /** 0 totalmente expirado .. 1 totalmente inspirado. */
  get value(): number {
    const p = this.phaseProgress;
    switch (this.phase) {
      case 'inhale':
        return easeInOutSine(p);
      case 'holdTop':
        return 1;
      case 'exhale':
        return 1 - easeInOutSine(p);
      case 'holdBottom':
        return 0;
    }
  }

  get phase(): BreathPhase {
    return PHASES[this.index];
  }

  /** 0 início da fase .. 1 fim da fase (serve para desenhar o anel do HUD). */
  get phaseProgress(): number {
    const p = this.elapsed / this.phaseDuration(this.index);
    return p < 0 ? 0 : p > 1 ? 1 : p;
  }

  get cycleDuration(): number {
    const c = this.cfg;
    return c.inhale + c.holdTop + c.exhale + c.holdBottom;
  }

  private advance(): void {
    this.index = (this.index + 1) % PHASES.length;
  }

  private phaseDuration(index: number): number {
    const c = this.cfg;
    switch (index) {
      case 0:
        return c.inhale;
      case 1:
        return c.holdTop;
      case 2:
        return c.exhale;
      default:
        return c.holdBottom;
    }
  }
}
