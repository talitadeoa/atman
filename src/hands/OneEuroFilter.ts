/**
 * Filtro One Euro (Casiez, Roussel & Vogel, CHI 2012).
 *
 * Landmarks de mão vibram mesmo com a mão parada, e ao mesmo tempo precisam
 * responder sem atraso quando o gesto acelera. Um passa-baixas fixo obrigaria
 * a escolher entre tremor visível e movimento atrasado. O One Euro resolve
 * isso deixando o cutoff variar com a velocidade do sinal: parado filtra
 * forte (mata o tremor), rápido filtra fraco (preserva a intenção).
 *
 * Concreto: cutoff(t) = minCutoff + beta * |velocidade|. O beta é o preço da
 * velocidade — quanto maior, mais rápido o filtro "abre" para acompanhar.
 */

export interface OneEuroOptions {
  /** cutoff com o sinal parado, em Hz; menor = mais estável, mais arrastado */
  minCutoff?: number;
  /** quanto o cutoff cresce por unidade de velocidade */
  beta?: number;
  /** cutoff do filtro da derivada, em Hz; suaviza o próprio beta */
  dCutoff?: number;
}

const TWO_PI = Math.PI * 2;

/**
 * Alpha do passa-baixas exponencial equivalente ao cutoff `cutoff` no passo
 * `dt`. É a forma exata (não aproximada) do filtro da referência, o que
 * mantém o comportamento igual em qualquer taxa de quadros.
 */
const smoothingFactor = (cutoff: number, dt: number): number => {
  const tau = 1 / (TWO_PI * cutoff);
  return 1 / (1 + tau / dt);
};

export class OneEuroFilter {
  private readonly minCutoff: number;
  private readonly beta: number;
  private readonly dCutoff: number;

  /** último valor filtrado */
  private value = 0;
  /** derivada filtrada, em unidades por segundo */
  private slope = 0;
  /** último valor bruto, para estimar a derivada do próximo passo */
  private raw = 0;
  private primed = false;

  constructor(opts: OneEuroOptions = {}) {
    this.minCutoff = opts.minCutoff ?? 1.2;
    this.beta = opts.beta ?? 0.35;
    this.dCutoff = opts.dCutoff ?? 1;
  }

  filter(value: number, dt: number): number {
    const step = dt > 0 ? dt : 1 / 60;

    // primeiro valor: não há derivada nem passado, então o filtro nasce nele
    // (evita um "puxão" a partir de zero típico de filtros mal inicializados)
    if (!this.primed) {
      this.value = value;
      this.raw = value;
      this.slope = 0;
      this.primed = true;
      return value;
    }

    const rawSlope = (value - this.raw) / step;
    this.raw = value;

    const dAlpha = smoothingFactor(this.dCutoff, step);
    this.slope += dAlpha * (rawSlope - this.slope);

    const cutoff = this.minCutoff + this.beta * Math.abs(this.slope);
    const alpha = smoothingFactor(cutoff, step);
    this.value += alpha * (value - this.value);

    return this.value;
  }

  /**
   * `reset(v)`: reposiciona o filtro em `v` mantendo-o primed — usado quando a
   * mão reaparece em outro lugar e não deve deslizar da posição antiga.
   * `reset()`: descarta o estado; o próximo `filter` volta a nascer no valor
   * bruto, como numa estreia.
   */
  reset(value?: number): void {
    this.slope = 0;
    if (value === undefined) {
      this.value = 0;
      this.raw = 0;
      this.primed = false;
      return;
    }
    this.value = value;
    this.raw = value;
    this.primed = true;
  }
}
