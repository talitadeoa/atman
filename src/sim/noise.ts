/**
 * Simplex noise 3D — implementação de Stefan Gustavson ("Simplex noise
 * demystified"), portada sem dependências.
 *
 * Por que simplex e não Perlin: o simplex 3D avalia 4 vértices por amostra em
 * vez de 8, tem menos artefatos direcionais e escala melhor. Aqui ele é chamado
 * ~512 vezes a cada 140 ms para o flow field — custo desprezível, mas o padrão
 * isótropo importa: qualquer viés de grade aparece como "tecidos" no campo.
 *
 * O módulo é livre de alocação no caminho quente: a permutação vive em
 * Uint8Array pré-alocados e toda a matemática usa escalares locais.
 */

const F3 = 1 / 3;
const G3 = 1 / 6;

/**
 * 12 gradientes: as arestas de um cubo unitário (12 arestas = 12 direções).
 * Em 3D o simplex tem 4 vértices, então 12 gradientes bastam para cobrir as
 * direções sem repetição visível. Não normalizados (norma sqrt(2)): o fator 32
 * no final já reescala a saída para ~[-1, 1].
 */
const GRAD3 = new Float32Array([
  1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0,
  1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1,
  0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1,
]);

/**
 * Permutação canônica: a tabela clássica de Ken Perlin, uma permutação de
 * 0..255 sem repetição. Fica intocada — é a semente determinística a partir da
 * qual seedPermutation() reembaralha. Se o próprio array fosse embaralhado in
 * place, reaplicar a mesma semente partiria de estados diferentes e o ruído
 * deixaria de ser reproduzível.
 */
const CANON_PERM = new Uint8Array([
  151, 160, 137, 91, 90, 15, 131, 13, 201, 95, 96, 53, 194, 233, 7, 225,
  140, 36, 103, 30, 69, 142, 8, 99, 37, 240, 21, 10, 23, 190, 6, 148,
  247, 120, 234, 75, 0, 26, 197, 62, 94, 252, 219, 203, 117, 35, 11, 32,
  57, 177, 33, 88, 237, 149, 56, 87, 174, 20, 125, 136, 171, 168, 68, 175,
  74, 165, 71, 134, 139, 48, 27, 166, 77, 146, 158, 231, 83, 111, 229, 122,
  60, 211, 133, 230, 220, 105, 92, 41, 55, 46, 245, 40, 244, 102, 143, 54,
  65, 25, 63, 161, 1, 216, 80, 73, 209, 76, 132, 187, 208, 89, 18, 169,
  200, 196, 135, 130, 116, 188, 159, 86, 164, 100, 109, 198, 173, 186, 3, 64,
  52, 217, 226, 250, 124, 123, 5, 202, 38, 147, 118, 126, 255, 82, 85, 212,
  207, 206, 59, 227, 47, 16, 58, 17, 182, 189, 28, 42, 223, 183, 170, 213,
  119, 248, 152, 2, 44, 154, 163, 70, 221, 153, 101, 155, 167, 43, 172, 9,
  129, 22, 39, 253, 19, 98, 108, 110, 79, 113, 224, 232, 178, 185, 112, 104,
  218, 246, 97, 228, 251, 34, 242, 193, 238, 210, 144, 12, 191, 179, 162, 241,
  81, 51, 145, 235, 249, 14, 239, 107, 49, 192, 214, 31, 181, 199, 106, 157,
  184, 84, 204, 176, 115, 121, 50, 45, 127, 4, 150, 254, 138, 236, 205, 93,
  222, 114, 67, 29, 24, 72, 243, 141, 128, 195, 78, 66, 215, 61, 156, 180,
]);

/** Cópia mutável, reembaralhada por seedPermutation(). */
const BASE_PERM = new Uint8Array(CANON_PERM);

/**
 * perm dobrada em 512 entradas: o índice usado é `i + perm[j + perm[k]]`, que
 * pode chegar a 510. Uma única tabela duplicada evita o `& 255` em cada acesso
 * (três por vértice, quatro vértices por amostra).
 */
const perm = new Uint8Array(512);
/** perm já reduzida módulo 12: evita um `%` por vértice. */
const permMod12 = new Uint8Array(512);

function rebuildTables(): void {
  for (let i = 0; i < 512; i++) {
    const p = BASE_PERM[i & 255];
    perm[i] = p;
    permMod12[i] = p % 12;
  }
}

rebuildTables();

/**
 * Reembaralha a permutação a partir de uma semente inteira (xorshift32).
 *
 * Determinístico de propósito: a mesma semente reconstrói exatamente o mesmo
 * campo, o que torna qualquer diferença visual investigável. Custo ocorre só na
 * troca de semente, nunca por frame.
 */
export function seedPermutation(seed: number): void {
  // 0 travaria o xorshift; cai para o primo áureo, que também é a semente base.
  let state = (seed | 0) || 0x9e3779b9;

  // Parte sempre da tabela canônica: mesma semente -> mesma permutação.
  BASE_PERM.set(CANON_PERM);

  // Fisher-Yates escrevendo direto na tabela base (sem alocar array auxiliar).
  for (let i = 255; i > 0; i--) {
    state ^= state << 13;
    state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;

    const j = state % (i + 1);
    const tmp = BASE_PERM[i];
    BASE_PERM[i] = BASE_PERM[j];
    BASE_PERM[j] = tmp;
  }

  rebuildTables();
}

/**
 * Ruído simplex 3D em ~[-1, 1].
 *
 * Sem alocação e sem estado mutável: pode ser chamado dentro de qualquer loop
 * quente. Os quatro vértices são avaliados em sequência, cada um contribuindo
 * com `t^4 * dot(gradiente, offset)`, onde `t` decai até zero na célula
 * adjacente — é isso que dá continuidade C1 sem custo de interpolação.
 */
export function simplex3(xin: number, yin: number, zin: number): number {
  // Inclinação para a célula simplex (tetraedros, não cubos).
  const s = (xin + yin + zin) * F3;
  const i = Math.floor(xin + s);
  const j = Math.floor(yin + s);
  const k = Math.floor(zin + s);

  // Desfaz a inclinação para obter coordenadas locais dentro do tetraedro.
  const t = (i + j + k) * G3;
  const x0 = xin - (i - t);
  const y0 = yin - (j - t);
  const z0 = zin - (k - t);

  // Ordena os offsets: define em qual tetraedro o ponto caiu.
  let i1 = 0;
  let j1 = 0;
  let k1 = 0;
  let i2 = 0;
  let j2 = 0;
  let k2 = 0;
  if (x0 >= y0) {
    if (y0 >= z0) {
      i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0;
    } else if (x0 >= z0) {
      i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1;
    } else {
      i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1;
    }
  } else {
    if (y0 < z0) {
      i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1;
    } else if (x0 < z0) {
      i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1;
    } else {
      i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0;
    }
  }

  const x1 = x0 - i1 + G3;
  const y1 = y0 - j1 + G3;
  const z1 = z0 - k1 + G3;
  const x2 = x0 - i2 + 2 * G3;
  const y2 = y0 - j2 + 2 * G3;
  const z2 = z0 - k2 + 2 * G3;
  const x3 = x0 - 1 + 3 * G3;
  const y3 = y0 - 1 + 3 * G3;
  const z3 = z0 - 1 + 3 * G3;

  const ii = i & 255;
  const jj = j & 255;
  const kk = k & 255;

  let n = 0;

  let t0 = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
  if (t0 > 0) {
    const g = permMod12[ii + perm[jj + perm[kk]]] * 3;
    t0 *= t0;
    n += t0 * t0 * (GRAD3[g] * x0 + GRAD3[g + 1] * y0 + GRAD3[g + 2] * z0);
  }

  let t1 = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
  if (t1 > 0) {
    const g = permMod12[ii + i1 + perm[jj + j1 + perm[kk + k1]]] * 3;
    t1 *= t1;
    n += t1 * t1 * (GRAD3[g] * x1 + GRAD3[g + 1] * y1 + GRAD3[g + 2] * z1);
  }

  let t2 = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
  if (t2 > 0) {
    const g = permMod12[ii + i2 + perm[jj + j2 + perm[kk + k2]]] * 3;
    t2 *= t2;
    n += t2 * t2 * (GRAD3[g] * x2 + GRAD3[g + 1] * y2 + GRAD3[g + 2] * z2);
  }

  let t3 = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
  if (t3 > 0) {
    const g = permMod12[ii + 1 + perm[jj + 1 + perm[kk + 1]]] * 3;
    t3 *= t3;
    n += t3 * t3 * (GRAD3[g] * x3 + GRAD3[g + 1] * y3 + GRAD3[g + 2] * z3);
  }

  // 32 é o fator de normalização empírico de Gustavson para 3D com estes
  // gradientes: leva a soma de contribuições para a faixa ~[-1, 1].
  return 32 * n;
}
