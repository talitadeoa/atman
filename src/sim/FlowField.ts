import { simplex3 } from './noise';

/**
 * Flow field vetorial 3D em grade regular.
 *
 * O campo é recalculado a cada ~140 ms — mais lento que o frame, porque o
 * objetivo é uma corrente estável que o olho possa acompanhar, e não ruído por
 * frame. Entre recálculos, `sample()` faz interpolação trilinear, então a
 * partícula nunca vê um degrau: o campo desliza continuamente no espaço.
 *
 * O avanço no tempo também é contínuo (o tempo entra como uma quarta dimensão no
 * ruído): a grade de 140 ms em 140 ms não "pisca" para um estado não
 * relacionado, ela é uma amostragem de uma corrente que já estava se movendo.
 * É isso que elimina o popping.
 */

/** Domínio de mundo coberto pela grade: [-5, 5] em cada eixo. */
const DOMAIN_MIN = -5;
const DOMAIN_MAX = 5;

/** Intervalo de recálculo da grade (segundos). */
const UPDATE_INTERVAL = 0.14;

/** Frequência espacial do ruído: ~2 células de ruído por domínio (vórtices grandes). */
const FREQ = 0.22;

/**
 * Velocidade de evolução no tempo, em unidades de ruído por segundo. Baixa de
 * propósito: o campo deve *derivar*, não redesenhar. A 0.06, o padrão atravessa
 * uma célula de ruído em ~17 s.
 */
const TIME_RATE = 0.06;

/** Frequência relativa da segunda oitava (redemoinhos menores). */
const DETAIL_FREQ = 2.3;

/**
 * A segunda oitava é 2.3× mais densa no espaço, mas não deve ser 2.3× mais
 * rápida no tempo — senão ela domina a taxa de mudança e o campo "ferve".
 * Este fator mantém o tempo da oitava de detalhe próximo do da oitava base.
 */
const DETAIL_TIME = 0.7;

/**
 * Rotação fixa aplicada nas coordenadas antes de amostrar o ruído (~36° em Y,
 * ~21° em X). Sem isso, os eixos do ruído coincidem com os eixos do mundo e a
 * grade de amostragem se alinha ao padrão — o campo denuncia a grade. Com a
 * rotação, o ruído é cortado em ângulo e o padrão desaparece.
 */
const ROT_Y = 0.63;
const ROT_X = 0.37;
const CY = Math.cos(ROT_Y);
const SY = Math.sin(ROT_Y);
const CX = Math.cos(ROT_X);
const SX = Math.sin(ROT_X);

export class FlowField {
  private readonly size: number;
  /** size³ vetores unitários: 3 floats por célula, layout [x, y, z] contíguo. */
  private readonly data: Float32Array;
  private readonly cells: number;
  private lastTime = Number.NEGATIVE_INFINITY;

  constructor(size = 8) {
    // Mínimo 2 para que exista célula seguinte na interpolação trilinear.
    const n = Math.max(2, Math.floor(size));
    this.size = n;
    this.cells = n * n * n;
    this.data = new Float32Array(this.cells * 3);
  }

  /**
   * Recalcula a grade a partir do ruído.
   *
   * `amplitude` (tipicamente o parâmetro `flow`) controla a energia do campo:
   * acima de zero entra uma segunda oitava de frequência maior, que quebra as
   * correntes grandes em redemoinhos menores. A saída da grade continua
   * normalizada — a força final é aplicada pelo chamador, através de um único
   * ganho, para que não existam duas escalas competindo.
   *
   * Chamado uma vez por frame pelo ForceField; o throttle de 140 ms acontece
   * aqui, para que nenhum chamador precise saber do intervalo.
   */
  update(time: number, amplitude: number): void {
    if (time >= this.lastTime && time - this.lastTime < UPDATE_INTERVAL) return;
    this.lastTime = time;

    const n = this.size;
    const data = this.data;
    const inv = 1 / (n - 1);
    const span = DOMAIN_MAX - DOMAIN_MIN;

    // Peso da segunda oitava limitado: amplitude extrema não pode virar ruído
    // branco (perderia a coerência espacial que dá a sensação de corrente).
    let detail = amplitude * 0.35;
    if (detail < 0) detail = 0;
    else if (detail > 0.7) detail = 0.7;

    const tw = time * TIME_RATE;
    let o = 0;

    for (let k = 0; k < n; k++) {
      const wz = DOMAIN_MIN + span * k * inv;
      for (let j = 0; j < n; j++) {
        const wy = DOMAIN_MIN + span * j * inv;
        for (let i = 0; i < n; i++) {
          const wx = DOMAIN_MIN + span * i * inv;

          // Rotação Y seguida de rotação X (ver constantes acima).
          const ry0 = wx * CY + wz * SY;
          const rz0 = -wx * SY + wz * CY;
          const rx = ry0;
          const ry = wy * CX - rz0 * SX;
          const rz = wy * SX + rz0 * CX;

          const px = rx * FREQ;
          const py = ry * FREQ;
          const pz = rz * FREQ;
          // O tempo desloca apenas a amostra: é a quarta dimensão da corrente.
          const st = py + tw;

          // Três amostras independentes (deslocamentos irracionais) para as três
          // componentes: componentes correlacionadas produzem fluxo em linha reta.
          let vx = simplex3(px, st, pz);
          let vy = simplex3(px + 31.4, st - 12.7, pz + 17.7);
          let vz = simplex3(px - 8.3, st + 43.1, pz - 25.9);

          if (detail > 0) {
            const dt2 = tw * DETAIL_TIME;
            vx += simplex3(px * DETAIL_FREQ + 5.1, py * DETAIL_FREQ + dt2, pz * DETAIL_FREQ - 3.7) * detail;
            vy += simplex3(px * DETAIL_FREQ + 91.2, py * DETAIL_FREQ + dt2 + 7.7, pz * DETAIL_FREQ + 63.4) * detail;
            vz += simplex3(px * DETAIL_FREQ - 44.6, py * DETAIL_FREQ + dt2 + 88.9, pz * DETAIL_FREQ + 12.2) * detail;
          }

          const len = Math.sqrt(vx * vx + vy * vy + vz * vz);
          if (len > 1e-5) {
            const invLen = 1 / len;
            vx *= invLen;
            vy *= invLen;
            vz *= invLen;
          } else {
            // Célula nula (ruído exatamente no zero): direção arbitrária estável
            // em vez de vetor nulo, que deixaria partículas sem fluxo.
            vx = 1;
            vy = 0;
            vz = 0;
          }

          data[o] = vx;
          data[o + 1] = vy;
          data[o + 2] = vz;
          o += 3;
        }
      }
    }

    // Remove a média do campo.
    //
    // Sem isso a grade tem uma direção preferencial (o ruído não é simétrico
    // numa amostra finita) e a nuvem inteira deriva como se houvesse vento. A
    // armadilha harmônica até equilibra a deriva, mas o campo passa a viver
    // fora do centro — e o rastro transforma essa deriva num borrão.
    // Subtrair a média é o que separa "turbulência" de "corrente de ar".
    let mx = 0;
    let my = 0;
    let mz = 0;
    const cells = n * n * n;
    for (let o = 0; o < cells * 3; o += 3) {
      mx += data[o];
      my += data[o + 1];
      mz += data[o + 2];
    }
    mx /= cells;
    my /= cells;
    mz /= cells;
    for (let o = 0; o < cells * 3; o += 3) {
      data[o] -= mx;
      data[o + 1] -= my;
      data[o + 2] -= mz;
    }
  }

  /**
   * Amostra o campo com interpolação trilinear e escreve 3 floats normalizados em
   * `out`. Fora do domínio, a amostra é presa à borda (o campo é contínuo para
   * fora, não explode).
   *
   * Zero alocação: todos os offsets e pesos são locais escalares, `out` é
   * reaproveitado pelo chamador. Esta função roda uma vez por partícula por
   * frame — 20 000 chamadas — então nada de objetos, arrays ou closures aqui.
   */
  sample(x: number, y: number, z: number, out: Float32Array): void {
    const n = this.size;
    const last = n - 1;
    const scale = (n - 1) / (DOMAIN_MAX - DOMAIN_MIN);

    let gx = (x - DOMAIN_MIN) * scale;
    let gy = (y - DOMAIN_MIN) * scale;
    let gz = (z - DOMAIN_MIN) * scale;
    if (gx < 0) gx = 0;
    else if (gx > last) gx = last;
    if (gy < 0) gy = 0;
    else if (gy > last) gy = last;
    if (gz < 0) gz = 0;
    else if (gz > last) gz = last;

    const ix = gx | 0;
    const iy = gy | 0;
    const iz = gz | 0;
    const ix1 = ix < last ? ix + 1 : ix;
    const iy1 = iy < last ? iy + 1 : iy;
    const iz1 = iz < last ? iz + 1 : iz;

    const fx = gx - ix;
    const fy = gy - iy;
    const fz = gz - iz;

    const data = this.data;
    const rowStride = n * 3;
    const layerStride = n * rowStride;

    const ox0 = ix * 3;
    const ox1 = ix1 * 3;
    const oy0 = iy * rowStride;
    const oy1 = iy1 * rowStride;
    const oz0 = iz * layerStride;
    const oz1 = iz1 * layerStride;

    const o000 = ox0 + oy0 + oz0;
    const o100 = ox1 + oy0 + oz0;
    const o010 = ox0 + oy1 + oz0;
    const o110 = ox1 + oy1 + oz0;
    const o001 = ox0 + oy0 + oz1;
    const o101 = ox1 + oy0 + oz1;
    const o011 = ox0 + oy1 + oz1;
    const o111 = ox1 + oy1 + oz1;

    // Pesos separáveis: o produto tri-linear das 8 esquinas.
    const lx0 = 1 - fx;
    const ly0 = 1 - fy;
    const lz0 = 1 - fz;
    const w000 = lx0 * ly0 * lz0;
    const w100 = fx * ly0 * lz0;
    const w010 = lx0 * fy * lz0;
    const w110 = fx * fy * lz0;
    const w001 = lx0 * ly0 * fz;
    const w101 = fx * ly0 * fz;
    const w011 = lx0 * fy * fz;
    const w111 = fx * fy * fz;

    const vx =
      data[o000] * w000 + data[o100] * w100 + data[o010] * w010 + data[o110] * w110 +
      data[o001] * w001 + data[o101] * w101 + data[o011] * w011 + data[o111] * w111;
    const vy =
      data[o000 + 1] * w000 + data[o100 + 1] * w100 + data[o010 + 1] * w010 + data[o110 + 1] * w110 +
      data[o001 + 1] * w001 + data[o101 + 1] * w101 + data[o011 + 1] * w011 + data[o111 + 1] * w111;
    const vz =
      data[o000 + 2] * w000 + data[o100 + 2] * w100 + data[o010 + 2] * w010 + data[o110 + 2] * w110 +
      data[o001 + 2] * w001 + data[o101 + 2] * w101 + data[o011 + 2] * w011 + data[o111 + 2] * w111;

    // A média de vetores unitários encurta o vetor: renormalizar mantém a força
    // constante em todo o volume e elimina "zonas mortas" no meio das células.
    const len = Math.sqrt(vx * vx + vy * vy + vz * vz);
    if (len > 1e-5) {
      const invLen = 1 / len;
      out[0] = vx * invLen;
      out[1] = vy * invLen;
      out[2] = vz * invLen;
    } else {
      out[0] = 0;
      out[1] = 0;
      out[2] = 0;
    }
  }
}
