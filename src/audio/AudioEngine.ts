/**
 * Áudio atmosférico do ATMAN — Web Audio puro, sem amostras e sem bibliotecas.
 *
 * A peça tem três camadas que nunca mudam de nota, só de cor:
 *  - drone em Lá (A2/A3/E4) com detune lentíssimo, o "corpo";
 *  - sub em 55 Hz que só aparece quando o peito enche, o "peso";
 *  - ruído rosa filtrado, o "ar" em volta do corpo.
 * Nada tem ataque: todo parâmetro chega ao destino por `setTargetAtTime` com
 * constante de tempo longa, porque um clique ou um transiente quebra o estado
 * de suspensão que a experiência está tentando criar.
 */

export interface AudioParams {
  /** 0 punho fechado .. 1 mão aberta */
  openness: number;
  /** 0 imóvel .. 1 movimento rápido */
  speed: number;
  /** 0 campo adormecido .. 1 campo aceso */
  activity: number;
  /** 0 expirado .. 1 inspirado */
  breath: number;
  /** índice do modo (0..2), sem o +1 que a UI exibe */
  modeIndex: number;
}

/** Teto absoluto do volume master: acima disso o drone cansa e satura. */
const MAX_VOLUME = 0.35;

/** Constante de tempo padrão de qualquer movimento espectral (segundos). */
const GLIDE = 0.35;

/** Transposição é a mudança mais "melódica"; desliza ainda mais devagar. */
const PITCH_GLIDE = 0.6;

/** Faixa do filtro principal: fechado = grave e escuro, aberto = brilhante. */
const LOWPASS_MIN = 300;
const LOWPASS_MAX = 2400;

/** Centro de repouso do bandpass do ruído. */
const BANDPASS_CENTER = 1500;

/** Ruído: um véu sempre presente, que engrossa com a atividade do campo. */
const NOISE_FLOOR = 0.01;
const NOISE_RANGE = 0.16;

/** Sub: quase ausente no fim da expiração, sustenta o fundo no topo. */
const SUB_FLOOR = 0.012;
const SUB_RANGE = 0.12;

/** Profundidade do LFO de detune em cents (≈ 4 cents, como um coro humano). */
const DETUNE_CENTS = 4;

const A2 = 110;
const A3 = 220;
const E4 = 329.6276;
const SUB_FREQ = 55;

interface VoiceLayout {
  baseFreq: number;
  /** ganho baixo por voz: três sines somados ainda ficam discretos */
  level: number;
  /** cada voz desafina no seu próprio ritmo — batimento irregular, não mecânico */
  lfoRate: number;
  /** só a camada alta acompanha a transposição do modo */
  transpose: boolean;
}

const VOICE_LAYOUT: readonly VoiceLayout[] = [
  { baseFreq: A2, level: 0.09, lfoRate: 0.058, transpose: false },
  { baseFreq: A3, level: 0.055, lfoRate: 0.061, transpose: false },
  { baseFreq: E4, level: 0.04, lfoRate: 0.066, transpose: true },
];

interface DroneVoice {
  osc: OscillatorNode;
  lfo: OscillatorNode;
  depth: GainNode;
  baseFreq: number;
  lfoRate: number;
  transpose: boolean;
}

interface SubVoice {
  osc: OscillatorNode;
  gain: GainNode;
}

interface NoiseBed {
  source: AudioBufferSourceNode;
  bandpass: BiquadFilterNode;
  gain: GainNode;
}

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.min(hi, Math.max(lo, v));
}

function clamp01(v: number): number {
  return clamp(v, 0, 1);
}

/**
 * Ruído rosa sintetizado por código (filtro de Paul Kellet) num buffer de 4 s.
 *
 * O buffer é emendado com um crossfade de 0,25 s entre o fim e o começo: sem
 * isso o loop produziria um estalo a cada 4 segundos — exatamente o transiente
 * que a peça evita.
 */
function pinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * 4);
  const fadeLength = Math.floor(sampleRate * 0.25);

  // Geramos fadeLength amostras a mais para ter com o que emendar o início.
  const raw = new Float32Array(length + fadeLength);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let peak = 0;

  for (let i = 0; i < raw.length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.963 * b1 + white * 0.2965164;
    b2 = 0.57 * b2 + white * 1.0526913;
    const pink = b0 + b1 + b2 + white * 0.1848;
    raw[i] = pink;
    const magnitude = Math.abs(pink);
    if (magnitude > peak) peak = magnitude;
  }

  const norm = peak > 0 ? 0.8 / peak : 1;
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < length; i++) {
    if (i < fadeLength) {
      const t = i / fadeLength;
      // t = 0 entrega o "rabo" (continuação do último sample); t = 1 entrega o
      // próprio início — a emenda fica contínua nos dois sentidos.
      data[i] = (raw[i] * t + raw[length + i] * (1 - t)) * norm;
    } else {
      data[i] = raw[i] * norm;
    }
  }

  return buffer;
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private lowpass: BiquadFilterNode | null = null;
  private sub: SubVoice | null = null;
  private noise: NoiseBed | null = null;
  private voices: DroneVoice[] = [];

  private volume = 0.25;
  private muted = false;
  private enabled = true;
  private disposed = false;

  private params: AudioParams = {
    openness: 0.5,
    speed: 0,
    activity: 0,
    breath: 0.5,
    modeIndex: 0,
  };

  /**
   * Só deve ser chamado a partir de um gesto do usuário (clique em "entrar"):
   * antes disso o navegador mantém o contexto suspenso. É idempotente — chamar
   * de novo reaproveita o grafo e apenas tenta retomar o contexto.
   */
  async init(): Promise<void> {
    if (this.disposed) return;

    if (!this.ctx) {
      try {
        this.build();
      } catch {
        // Sem Web Audio (navegador antigo / contexto bloqueado) o app segue mudo.
        return;
      }
    }

    await this.resume();
  }

  resume(): Promise<void> {
    const ctx = this.ctx;
    if (!ctx || this.disposed) return Promise.resolve();

    if (ctx.state === 'running') return Promise.resolve();

    return ctx.resume().catch(() => {
      // Sem gesto válido o contexto continua suspenso; o próximo resume tenta
      // de novo. Falhar aqui não pode derrubar o app.
    });
  }

  /** Volume master 0..1 na API, mas nunca acima de 0.35 no grafo. */
  setVolume(v: number): void {
    this.volume = clamp(v, 0, MAX_VOLUME);
    this.applyGain();
  }

  setMuted(m: boolean): void {
    this.muted = m;
    this.applyGain();
  }

  /** Conveniência para o botão de mudo da UI; devolve o estado resultante. */
  toggleMuted(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  /**
   * Liga/desliga a peça por ganho, sem suspender o contexto: o retorno é
   * imediato e sem estalo, e o drone não "recomeça" ao reativar.
   */
  setEnabled(on: boolean): void {
    this.enabled = on;
    this.applyGain();
  }

  /** Chamado ~12×/s. Só agenda alvos suaves; nenhum nó é criado aqui. */
  update(p: AudioParams): void {
    if (this.disposed) return;

    this.params = {
      openness: clamp01(p.openness),
      speed: clamp01(p.speed),
      activity: clamp01(p.activity),
      breath: clamp01(p.breath),
      modeIndex: Number.isFinite(p.modeIndex) ? Math.round(p.modeIndex) : 0,
    };

    this.applyParams();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) {
      this.teardown();
      return;
    }

    // Fechar o contexto com som tocando gera um clique. Fade primeiro, fecha
    // depois — a peça termina como começou, sem transiente.
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(0, now, GLIDE);
    window.setTimeout(() => this.teardown(), 2000);
  }

  // ------------------------------------------------------------- grafo

  private build(): void {
    const ctx = new AudioContext({ latencyHint: 'playback' });
    this.ctx = ctx;

    // ------------------------------------------------------- saída
    // O compressor existe para o drone nunca "estourar" quando o campo fica
    // intenso (abertura + atividade + inspiração ao mesmo tempo).
    const master = ctx.createGain();
    master.gain.value = 0; // sobe por setTargetAtTime: começo sem estalo

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 10;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.02;
    compressor.release.value = 0.25;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = this.cutoff();
    lowpass.Q.value = 0.7; // sem ressonância: nada de assobio na varredura

    lowpass.connect(master);
    master.connect(compressor);
    compressor.connect(ctx.destination);

    this.master = master;
    this.lowpass = lowpass;

    // ------------------------------------------------------- drone
    // Três sines em Lá. O detune não é vibrato: a profundidade de 4 cents e o
    // LFO de ~0,06 Hz só desalinham as vozes muito devagar, o que dá o
    // batimento lento e evita o som "parado" de um drone digital.
    this.voices = VOICE_LAYOUT.map((voice) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = voice.transpose
        ? voice.baseFreq * Math.pow(2, this.semitones() / 12)
        : voice.baseFreq;

      const gain = ctx.createGain();
      gain.gain.value = voice.level;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = voice.lfoRate;

      const depth = ctx.createGain();
      depth.gain.value = DETUNE_CENTS;

      lfo.connect(depth);
      depth.connect(osc.detune);
      osc.connect(gain);
      gain.connect(lowpass);

      osc.start();
      lfo.start();

      return {
        osc,
        lfo,
        depth,
        baseFreq: voice.baseFreq,
        lfoRate: voice.lfoRate,
        transpose: voice.transpose,
      };
    });

    // ------------------------------------------------------- sub
    // 55 Hz é a oitava abaixo do A2: dá peso sem disputar o centro do drone.
    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.value = SUB_FREQ;

    const subGain = ctx.createGain();
    subGain.gain.value = SUB_FLOOR + SUB_RANGE * this.params.breath;

    subOsc.connect(subGain);
    subGain.connect(lowpass);
    subOsc.start();
    this.sub = { osc: subOsc, gain: subGain };

    // ------------------------------------------------------- ar
    const source = ctx.createBufferSource();
    source.buffer = pinkNoiseBuffer(ctx);
    source.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = this.bandCenter(Math.pow(2, this.semitones() / 12));
    bandpass.Q.value = 0.8; // Q baixo: véu, não assobio

    const noiseGain = ctx.createGain();
    noiseGain.gain.value = NOISE_FLOOR + NOISE_RANGE * this.params.activity;

    source.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(lowpass);
    source.start();
    this.noise = { source, bandpass, gain: noiseGain };

    // Primeiro agendamento, já suave: o volume sobe do zero em ~1 s.
    this.applyParams();
    this.applyGain();
  }

  // --------------------------------------------------------- mapeamentos

  /** Transposição por modo: -5, 0 e +5 semitons — todos dentro da escala de Lá. */
  private semitones(): number {
    return clamp((this.params.modeIndex - 1) * 5, -5, 5);
  }

  /**
   * Abertura → corte do lowpass, em escala logarítmica (a percepção de brilho
   * é log). A expiração ainda inclina o espectro ~8% — o "tilt" do requisito.
   */
  private cutoff(): number {
    const { openness, breath } = this.params;
    const base = LOWPASS_MIN * Math.pow(LOWPASS_MAX / LOWPASS_MIN, openness);
    const tilt = 0.92 + 0.16 * breath;
    return clamp(base * tilt, LOWPASS_MIN, LOWPASS_MAX);
  }

  /** Centro do bandpass: acompanha a transposição e abre com a atividade. */
  private bandCenter(ratio: number): number {
    return clamp(BANDPASS_CENTER * ratio * (0.85 + 0.35 * this.params.activity), 300, 5000);
  }

  private applyParams(): void {
    const ctx = this.ctx;
    const lowpass = this.lowpass;
    const sub = this.sub;
    const noise = this.noise;
    if (!ctx || !lowpass || !sub || !noise) return;

    const now = ctx.currentTime;
    const p = this.params;
    const ratio = Math.pow(2, this.semitones() / 12);

    lowpass.frequency.setTargetAtTime(this.cutoff(), now, GLIDE);

    noise.gain.gain.setTargetAtTime(NOISE_FLOOR + NOISE_RANGE * p.activity, now, GLIDE);
    noise.bandpass.frequency.setTargetAtTime(this.bandCenter(ratio), now, GLIDE);

    sub.gain.gain.setTargetAtTime(SUB_FLOOR + SUB_RANGE * p.breath, now, GLIDE);

    // Atividade mexe no detune só um pouco: mais movimento no ar, sem chegar a
    // vibrato. Velocidade acelera o LFO — a respiração do drone acompanha a mão.
    const depth = DETUNE_CENTS * (1 + 0.75 * p.activity);
    const rateScale = 0.85 + 0.5 * p.speed;

    for (const voice of this.voices) {
      voice.depth.gain.setTargetAtTime(depth, now, GLIDE);
      voice.lfo.frequency.setTargetAtTime(voice.lfoRate * rateScale, now, GLIDE);
      if (voice.transpose) {
        voice.osc.frequency.setTargetAtTime(voice.baseFreq * ratio, now, PITCH_GLIDE);
      }
    }
  }

  private applyGain(): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;

    const target = this.enabled && !this.muted ? this.volume : 0;
    master.gain.setTargetAtTime(target, ctx.currentTime, GLIDE);
  }

  // ------------------------------------------------------------ limpeza

  private teardown(): void {
    const ctx = this.ctx;
    if (!ctx) return;

    try {
      for (const voice of this.voices) {
        voice.osc.stop();
        voice.lfo.stop();
      }
      this.sub?.osc.stop();
      this.noise?.source.stop();
    } catch {
      // Nó já parado (dispose repetido) não precisa de tratamento.
    }

    this.master?.disconnect();
    this.voices = [];
    this.sub = null;
    this.noise = null;
    this.master = null;
    this.lowpass = null;
    this.ctx = null;

    void ctx.close().catch(() => undefined);
  }
}
