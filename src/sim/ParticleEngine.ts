import type { HandSample } from '../core/types';
import type { ForceField } from './ForceField';

/**
 * ParticleEngine — o núcleo da simulação.
 *
 * Regra de ouro deste arquivo: o loop de `step()` não aloca, não cria objetos e
 * não navega em objetos. Todo estado vive em Float32Array planos, e todos os
 * parâmetros do campo são copiados para variáveis locais antes do loop. Um
 * acesso a `field.attractGain` dentro do loop custaria 20 000 leituras de
 * propriedade por frame; uma variável local custa uma, no topo.
 *
 * Layout: xyz intercalados em `positions` (é o que o BufferGeometry espera e o
 * que mantém as três componentes na mesma linha de cache), tudo o mais indexado
 * por partícula.
 */

/** Espiral áurea: ângulo entre partículas consecutivas numa distribuição uniforme. */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/**
 * Inverso do número áureo (0.618...). A sequência `frac(i * 1/φ)` é uniforme em
 * 0..1 para *qualquer* prefixo — é o que permite semear só as partículas novas
 * quando a população cresce, sem que elas caiam sobre as que já existiam.
 */
const INV_PHI = (Math.sqrt(5) - 1) / 2;

/** Passo máximo de integração. Evita explosão numérica depois de um stall. */
const MAX_STEP = 1 / 30;

// --- atrator / repulsor da mão ---------------------------------------------

/** Fração da força mantida no centro do núcleo (0 = mola pura, 1 = puxão total). */
/** Corte do atrator em r² = 64 (r = 8): além disso a contribuição é < 0.1%. */
/**
 * Raio da gaussiana do repulsor. A gaussiana empurra só a "casca" em volta da
 * mão: partículas distantes sentem quase nada, partículas coladas são
 * expulsas. Uma queda 1/r² empurraria o enxame inteiro e o gesto viraria um
 * botão de explosão global.
 */
const REPEL_SIGMA2 = 2.6;

/** Corte do repulsor: exp(-18/2.6) ≈ 0.001, indistinguível de zero. */
const REPEL_CUT2 = 18;

// --- vórtice ---------------------------------------------------------------

/** Decaimento do vórtice com a distância: 1/(1 + 0.25 r²). */
/** Peso da componente vertical do vórtice (a tangente continua sendo o principal). */
// --- integração e energia --------------------------------------------------

/** Expoente máximo do atrito por passo: além disso o frame foi anormal. */
const DAMP_EXP_MAX = 4;

/** Suavização da energia (valor por frame) — brilho não pisca. */
/**
 * Difusão: aceleração aleatória por partícula, por segundo.
 *
 * É o único termo do sistema que *destrói* estrutura. Sem ele, advecção com
 * atrito converge para as variedades invariantes do flow field e a nuvem vira
 * um fio brilhante. Com ele, a mesma nuvem preenche um volume e lê como gás.
 * O valor baixo já basta: 0.5 u/s² de ruído branco supera facilmente a
 * organização que o flow tenta impor em poucos segundos.
 */
const DIFFUSION_BASE = 2.4;

/**
 * Rigidez da mola que prende cada partícula à posição de nascimento.
 *
 * Este é o único número que decide se o campo é uma nebulosa estável ou uma
 * equação diferencial à solta. ~3.5 dá deslocamento visível sob gesto e retorno
 * em meio segundo, sem nunca perder a forma.
 */
const ANCHOR_STIFFNESS = 3.5;

/** Acréscimo de difusão conforme o campo é agitado (0..1 de atividade). */
const DIFFUSION_ACTIVITY = 4.2;

/** Tempo de resposta do brilho por partícula, em segundos. */
const ENERGY_TAU = 0.12;

/** Superfície mínima de energia: nenhuma partícula fica completamente apagada. */
const ENERGY_FLOOR = 0.15;

/** Peso da velocidade normalizada e da proximidade da mão dentro da energia. */
const ENERGY_SPEED = 0.55;
const ENERGY_HAND = 0.45;

/** Largura da zona de brilho em torno da mão (em r²). */
const HAND_GLOW = 0.6;

export class ParticleEngine {
  private cap: number;
  private active: number;

  // Buffers na capacidade máxima: crescer/encolher nunca realoca enquanto o
  // slider está dentro do que já foi alocado. As views públicas expõem apenas
  // a faixa ativa, que é o que a geometria deve desenhar.
  private posBuf: Float32Array;
  private velBuf: Float32Array;
  private energyBuf: Float32Array;
  private sizeBuf: Float32Array;
  private seedBuf: Float32Array;
  private invMassBuf: Float32Array;
  /** Estado do gerador pseudoaleatório de cada partícula (difusão). */
  private rngBuf: Uint32Array;
  /**
   * Posição de repouso de cada partícula ("âncora").
   *
   * A simulação NÃO decide a forma do campo: a âncora decide. Sem isso, um
   * sistema de advecção com atrito sempre degenera — ou colapsa num ponto, ou
   * encontra uma variedade atratora e vira filamento, ou empilha tudo numa
   * região do flow field. Já vi as três coisas acontecerem aqui.
   * Com a âncora, a topologia é estável por construção e as forças só produzem
   * deslocamento local, que relaxa. É o que separa "nebulosa viva" de "equação
   * diferencial fazendo o que quer".
   */
  private homeBuf: Float32Array;

  private posView: Float32Array;
  private energyView: Float32Array;
  private sizeView: Float32Array;
  private seedView: Float32Array;

  /** Destino do sampleFlow: um único Float32Array(3) reaproveitado. */
  private readonly flowOut = new Float32Array(3);

  /** Última posição válida da mão: o campo não pode colapsar quando ela sai. */
  private handX = 0;
  private handY = 0;
  private handZ = 0;

  constructor(count: number) {
    const cap = Math.max(1, Math.floor(count));
    this.cap = cap;
    this.active = cap;
    this.posBuf = new Float32Array(cap * 3);
    this.velBuf = new Float32Array(cap * 3);
    this.energyBuf = new Float32Array(cap);
    this.sizeBuf = new Float32Array(cap);
    this.seedBuf = new Float32Array(cap);
    this.invMassBuf = new Float32Array(cap);
    this.rngBuf = new Uint32Array(cap);
    this.homeBuf = new Float32Array(cap * 3);
    this.posView = this.posBuf;
    this.energyView = this.energyBuf;
    this.sizeView = this.sizeBuf;
    this.seedView = this.seedBuf;

    this.seedRange(0, cap);
  }

  get count(): number {
    return this.active;
  }

  /** 3*count, compartilhado com o BufferGeometry (mesma memória, sem cópia). */
  get positions(): Float32Array {
    return this.posView;
  }

  /** count, 0..1: intensidade de cor. */
  get energy(): Float32Array {
    return this.energyView;
  }

  /** count: tamanho base por partícula. */
  get sizes(): Float32Array {
    return this.sizeView;
  }

  /** count, 0..1: fase estável por partícula, para variação no shader. */
  get seeds(): Float32Array {
    return this.seedView;
  }

  /**
   * Redimensiona a população preservando tudo o que já existe.
   *
   * As partículas sobreviventes mantêm posição, velocidade e energia — encolher
   * e voltar não reinicia o enxame. As novas nascem no casulo. O crescimento é
   * feito com folga (1.5×) para que arrastar o slider não realoque a cada passo.
   */
  setCount(n: number): void {
    const wanted = Math.max(1, Math.floor(n));
    if (wanted > this.cap) {
      const grown = Math.max(wanted, Math.ceil(this.cap * 1.5));
      const oldPos = this.posBuf;
      const oldVel = this.velBuf;
      const oldEnergy = this.energyBuf;
      const oldSize = this.sizeBuf;
      const oldSeed = this.seedBuf;
      const oldInvMass = this.invMassBuf;
      const oldRng = this.rngBuf;
      const oldHome = this.homeBuf;

      this.cap = grown;
      this.posBuf = new Float32Array(grown * 3);
      this.velBuf = new Float32Array(grown * 3);
      this.energyBuf = new Float32Array(grown);
      this.sizeBuf = new Float32Array(grown);
      this.seedBuf = new Float32Array(grown);
      this.invMassBuf = new Float32Array(grown);
      this.rngBuf = new Uint32Array(grown);
      this.homeBuf = new Float32Array(grown * 3);

      // Copia a faixa antiga inteira: quem está fora da faixa ativa é
      // re-semeado abaixo, ao voltar a ser ativo.
      this.posBuf.set(oldPos);
      this.velBuf.set(oldVel);
      this.energyBuf.set(oldEnergy);
      this.sizeBuf.set(oldSize);
      this.seedBuf.set(oldSeed);
      this.invMassBuf.set(oldInvMass);
      this.rngBuf.set(oldRng);
      this.homeBuf.set(oldHome);
    }

    const previous = this.active;
    this.active = wanted;
    this.refreshViews();
    // Todo índice que acabou de entrar na faixa ativa nasce no casulo.
    if (wanted > previous) this.seedRange(previous, wanted);
  }

  private refreshViews(): void {
    const n = this.active;
    // subarray é view, não cópia: o BufferGeometry continua lendo a mesma memória.
    this.posView = this.posBuf.subarray(0, n * 3);
    this.energyView = this.energyBuf.subarray(0, n);
    this.sizeView = this.sizeBuf.subarray(0, n);
    this.seedView = this.seedBuf.subarray(0, n);
  }

  /**
   * Inicialização em casulo esférico.
   *
   * O raio é `0.7 + 2.1 * random^0.55`: o expoente < 1 empurra a massa para
   * fora, então o núcleo fica menos denso que a casca e o primeiro gesto tem
   * espaço para agir. O eixo Y é achatado em 0.78 (um casulo, não uma esfera).
   *
   * Azimute no ângulo áureo e cosseno polar numa sequência áurea de partes
   * fracionárias: cobertura uniforme sem aglomerados (o que `Math.random()`
   * puro produziria) e, diferente de uma espiral normalizada por `n`, o padrão
   * não depende do total — crescer a população acrescenta partículas nas
   * lacunas em vez de re-semeá-las sobre as existentes.
   */
  private seedRange(from: number, to: number): void {
    const pos = this.posBuf;
    const vel = this.velBuf;
    const energy = this.energyBuf;
    const sizes = this.sizeBuf;
    const seeds = this.seedBuf;
    const invMass = this.invMassBuf;
    const rng = this.rngBuf;
    const home = this.homeBuf;

    for (let i = from; i < to; i++) {
      const i3 = i * 3;

      // Expoente > 1 concentra massa no centro: sem ele a casca começa em 0.7
      // e o núcleo fica vazio, o que lê como um buraco no meio da nebulosa.
      // Como a compressão é uma escala (e não uma força), a distribuição
      // inicial é a distribuição final — vale acertá-la aqui.
      const r = 3.1 * Math.pow(Math.random(), 1.05);

      const cosT = 1 - 2 * (((i + 0.5) * INV_PHI) % 1);
      const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
      // A torção proporcional ao raio pré-inclina o casulo em espiral: sem ela o
      // estado inicial é uma bola homogênea e o vórtice leva segundos para impor
      // estrutura. Com ela o campo já nasce com braços.
      const phi = i * GOLDEN_ANGLE + r * 0.85;

      const x = Math.cos(phi) * sinT * r;
      const y = cosT * r * 0.86;
      const z = Math.sin(phi) * sinT * r;

      pos[i3] = x;
      pos[i3 + 1] = y;
      pos[i3 + 2] = z;
      home[i3] = x;
      home[i3 + 1] = y;
      home[i3 + 2] = z;

      vel[i3] = 0;
      vel[i3 + 1] = 0;
      vel[i3 + 2] = 0;

      const seed = Math.random();
      seeds[i] = seed;
      sizes[i] = 0.55 + seed * 0.9;
      energy[i] = 0;

      // invMass 0.7..1.4: respostas diferentes dão paralaxe — com todas iguais,
      // o enxame inteiro se move como um bloco e perde a sensação de matéria.
      invMass[i] = 0.7 + Math.random() * 0.7;
      // Semente própria do gerador de difusão: i*2654435761 espalha os estados
      // iniciais sem correlação entre vizinhos.
      rng[i] = (i * 2654435761) >>> 0;
    }
  }

  /**
   * Um passo de simulação.
   *
   * Semi-implícito (Euler simplético): atualiza velocidade e só depois posição,
   * com o passo travado em 1/30 s. É estável com atrito e não acumula energia
   * como o Euler explícito, o que importa quando a aceleração passa de 20.
   */
  step(dt: number, field: ForceField, hand: HandSample): void {
    const n = this.active;
    if (n === 0 || dt <= 0) return;

    const h = dt < MAX_STEP ? dt : MAX_STEP;

    // A mão sai do quadro constantemente (mão abaixada, oclusão). Se o atrator
    // fosse desligado, o enxame colapsaria. Guardamos a última posição válida e
    // o campo continua exatamente de onde estava.
    if (hand.detected) {
      this.handX = hand.x;
      this.handY = hand.y;
      this.handZ = hand.z;
    }
    const hx = this.handX;
    const hy = this.handY;
    const hz = this.handZ;

    // --- hoisting: um acesso por frame, não um por partícula -----------------
    const repel = field.repelGain;
    const flow = field.flowGain;
    const radial = field.radialGain;
    const containment = field.containmentGain;
    const radius = field.radius;
    const maxSpeed = field.maxSpeed;

    // Atrito elevado ao passo real, com expoente limitado: reproduz o
    // amortecimento por frame em qualquer framerate sem poder explodir.
    let dampExp = h * 60;
    if (dampExp > DAMP_EXP_MAX) dampExp = DAMP_EXP_MAX;
    const damp = Math.pow(field.dampingFactor, dampExp);

    const pos = this.posBuf;
    const vel = this.velBuf;
    const energy = this.energyBuf;
    const invMass = this.invMassBuf;
    const rng = this.rngBuf;
    const home = this.homeBuf;
    const flowOut = this.flowOut;
    const invMaxSpeed = maxSpeed > 0 ? 1 / maxSpeed : 0;
    // Constante de tempo do brilho (~0.12 s), independente de framerate.
    const energyAlpha = 1 - Math.exp(-h / ENERGY_TAU);

    // A difusão cresce com a atividade: parado o gás fica liso, em movimento
    // ele ferve. É o único termo que QUEBRA estrutura — por isso é o que
    // impede o campo de colapsar em fios.
    const diffusion = DIFFUSION_BASE + field.activity * DIFFUSION_ACTIVITY;

    for (let i = 0, i3 = 0; i < n; i++, i3 += 3) {
      const x = pos[i3];
      const y = pos[i3 + 1];
      const z = pos[i3 + 2];
      const m = invMass[i];

      let ax = 0;
      let ay = 0;
      let az = 0;

      // --- âncora -----------------------------------------------------------
      // Mola para a posição de repouso. É a força dominante de propósito: as
      // outras só a deslocam. k alto = campo rígido e limpo, k baixo = gosma.
      const kAnchor = ANCHOR_STIFFNESS;
      ax += (home[i3] - x) * kAnchor;
      ay += (home[i3 + 1] - y) * kAnchor;
      az += (home[i3 + 2] - z) * kAnchor;

      // --- difusão ----------------------------------------------------------
      // Sem este termo o sistema degenera: advecção + atrito convergem para as
      // variedades invariantes do campo, e a nuvem vira filamento. Ruído branco
      // por partícula é o que transforma linhas de fluxo em gás. Um LCG
      // inteiro custa ~4 ops e não aloca, diferente de Math.random().
      let seed = (rng[i] * 1664525 + 1013904223) >>> 0;
      const jx = seed / 4294967296 - 0.5;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const jy = seed / 4294967296 - 0.5;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const jz = seed / 4294967296 - 0.5;
      rng[i] = seed;
      ax += jx * diffusion;
      ay += jy * diffusion;
      az += jz * diffusion;

      // --- repulsor local na mão -------------------------------------------
      const dx = hx - x;
      const dy = hy - y;
      const dz = hz - z;
      const handR2 = dx * dx + dy * dy + dz * dz;

      if (repel !== 0 && handR2 < REPEL_CUT2) {
        // Repulsor anular, não pontual.
        //
        // A forma 1/r tinha um problema visível: com a mão no centro da nuvem
        // ela escavava um buraco no núcleo e o campo virava uma casca oca.
        // Multiplicar por r/(r+0.8) zera a força no centro e faz o empurrão
        // máximo numa coroa em volta da mão — que é como uma mão aberta
        // realmente desloca um volume.
        const rHand = Math.sqrt(handR2) + 1e-4;
        const falloff = Math.exp(-handR2 / REPEL_SIGMA2);
        const shape = rHand / (rHand + 0.8);
        const k = (repel * falloff * shape) / rHand;
        ax -= dx * k;
        ay -= dy * k;
        az -= dz * k;
      }

      const r2 = x * x + y * y + z * z;

      // --- radial da respiração --------------------------------------------
      // Escala o volume inteiro: inspiração empurra para fora, expiração puxa
      // para dentro. Só calcula a raiz quando existe termo radial.
      if (radial !== 0) {
        const rLen = Math.sqrt(r2);
        if (rLen > 1e-4) {
          const k = radial / rLen;
          ax += x * k;
          ay += y * k;
          az += z * k;
        }
      }

      // --- corrente procedural ---------------------------------------------
      if (flow !== 0) {
        field.sampleFlow(x, y, z, flowOut);
        ax += flowOut[0] * flow;
        ay += flowOut[1] * flow;
        az += flowOut[2] * flow;
      }

      // --- armadilha harmônica ----------------------------------------------
      // Mola ativa em TODO o volume, não só fora de um raio. Uma contenção que
      // só age após `radius` deixa a nuvem estabilizar sempre um pouco além do
      // raio (e fora do enquadramento da câmera). A armadilha harmônica dá ao
      // campo um tamanho próprio, gaussiano e previsível: r ~ radius em
      // equilíbrio com o flow, e nunca uma parede.
      {
        const k = -containment / radius;
        ax += x * k;
        ay += y * k;
        az += z * k;
      }

      // invMass converte força em aceleração (a = F/m) para o total: massas
      // diferentes respondem com atrasos diferentes ao mesmo campo.
      let vx = (vel[i3] + ax * h * m) * damp;
      let vy = (vel[i3 + 1] + ay * h * m) * damp;
      let vz = (vel[i3 + 2] + az * h * m) * damp;

      let speed = Math.sqrt(vx * vx + vy * vy + vz * vz);
      if (speed > maxSpeed) {
        // Teto de velocidade: é o que mantém a integração estável quando várias
        // forças se somam perto da mão (o ponto de maior aceleração).
        const k = maxSpeed / speed;
        vx *= k;
        vy *= k;
        vz *= k;
        speed = maxSpeed;
      }

      vel[i3] = vx;
      vel[i3 + 1] = vy;
      vel[i3 + 2] = vz;

      pos[i3] = x + vx * h;
      pos[i3 + 1] = y + vy * h;
      pos[i3 + 2] = z + vz * h;

      // --- energia: velocidade + proximidade da mão -------------------------
      // Perto da mão a partícula brilha mesmo lenta — é assim que a mão "acende"
      // o enxame antes de arrastá-lo.
      const target =
        ENERGY_FLOOR + ENERGY_SPEED * speed * invMaxSpeed + ENERGY_HAND / (1 + handR2 * HAND_GLOW);
      // Suavização com constante de tempo real, não por frame: com 0.82/0.18
      // fixos o brilho respondia ao dobro da velocidade a 120 Hz. Aqui o
      // comportamento é o mesmo em qualquer taxa de atualização.
      const e = target > 1 ? 1 : target;
      energy[i] += (e - energy[i]) * energyAlpha;
    }
  }
}
