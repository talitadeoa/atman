import { AudioEngine } from '../audio/AudioEngine';
import { GestureAnalyzer } from '../hands/GestureAnalyzer';
import { HandTracker } from '../hands/HandTracker';
import { VirtualHand } from '../hands/VirtualHand';
import { VisualEngine } from '../render/VisualEngine';
import { ForceField } from '../sim/ForceField';
import { ParticleEngine } from '../sim/ParticleEngine';
import { BreathingEngine } from '../state/BreathingEngine';
import { MODES } from '../state/modes';
import { UIController } from '../ui/UIController';
import { type FieldParams, type HandSample, type ModeId, type TrackerStatus } from './types';

/** Quantidade de partículas que o dispositivo provavelmente aguenta. */
function defaultParticleCount(): number {
  const cores = navigator.hardwareConcurrency ?? 4;
  const mobile = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 720;
  if (mobile) return 7000;
  if (cores <= 4) return 11000;
  return 18000;
}

/**
 * Orquestrador.
 *
 * Regra de ouro: este arquivo só *liga* os módulos e cuida do relógio. Nenhuma
 * física, nenhuma matemática de gesto, nenhuma chamada de WebGL. Se algo aqui
 * começar a crescer, é sinal de que pertence a outro módulo.
 */
export class App {
  private readonly ui = new UIController();
  private readonly canvas: HTMLCanvasElement;
  private readonly video: HTMLVideoElement;

  private readonly visual: VisualEngine;
  private readonly particles: ParticleEngine;
  private readonly field = new ForceField();
  private readonly analyzer = new GestureAnalyzer();
  private readonly audio = new AudioEngine();
  private readonly breathing: BreathingEngine;

  private readonly tracker: HandTracker;
  private readonly virtualHand: VirtualHand;

  private mode: ModeId = 'convergence';
  private hand: HandSample;
  private useCamera = false;
  /** o fallback por ponteiro está ativo (a câmera não está) */
  private virtualActive = false;
  private paused = false;
  private started = false;

  private activity = 0;
  private frame = 0;
  private last = 0;
  private raf = 0;
  private fps = 60;

  private audioClock = 0;
  private uiClock = 0;
  private lastBreath = 0;

  constructor() {
    this.canvas = document.getElementById('c') as HTMLCanvasElement;
    this.video = document.getElementById('cam') as HTMLVideoElement;

    const count = defaultParticleCount();
    this.ui.syncParticleCount(count);

    this.visual = new VisualEngine(this.canvas);
    this.particles = new ParticleEngine(count);
    this.visual.setParticles(this.particles);
    this.visual.setTrail(MODES[this.mode].trail);

    this.breathing = new BreathingEngine(MODES[this.mode].breath);
    this.field.setTargets(MODES[this.mode].params);

    this.tracker = new HandTracker(this.video);
    this.tracker.onStatusChange = (s) => this.onTrackerStatus(s);
    this.virtualHand = new VirtualHand(this.canvas);

    this.hand = this.analyzer.update(null, 0.016, 1.777);
    this.bindUI();
  }

  // ------------------------------------------------------------------ boot

  private bindUI(): void {
    this.ui.onStart = () => void this.start();
    this.ui.onModeChange = (id) => this.setMode(id);
    this.ui.onSettingsChange = (s, key) => this.onSettings(s, key);
    this.ui.onTogglePause = () => this.togglePause();
    this.ui.onToggleMute = () => this.toggleMute();
    this.ui.onToggleCamera = () => void this.toggleCamera();
    this.ui.onFullscreen = () => {
      this.toggleFullscreen();
    };
  }

  private async start(): Promise<void> {
    if (this.started) return;
    this.started = true;

    this.audio.setVolume(this.ui.settings.volume);
    void this.audio.init().then(() => this.audio.resume());

    this.startLoop();
    this.setMode('convergence');

    try {
      await this.tracker.init();
      await this.tracker.start();
      this.useCamera = true;
    } catch {
      this.useCamera = false;
      this.virtualHand.attach();
      this.virtualActive = true;
      this.ui.setStatus({
        state: 'virtual',
        message: 'ponteiro',
        fps: 0,
        hands: 0,
      });
    }
  }

  private setMode(id: ModeId): void {
    this.mode = id;
    const mode = MODES[id];
    this.field.setTargets(mode.params);
    this.breathing.configure(mode.breath);
    this.applyTrail();
    this.visual.setCamera(mode.camera.distance, mode.camera.fov);
    this.ui.setMode(id, mode.name);
  }

  private onSettings(s: typeof this.ui.settings, key: keyof typeof s): void {
    switch (key) {
      case 'intensity':
        this.visual.setParticleScale(s.intensity);
        // a intensidade também mexe no campo: o gesto "pega" mais ou menos
        this.field.setTargets(scaled(MODES[this.mode].params, s.intensity));
        break;
      case 'sensitivity':
        this.analyzer.setSensitivity(s.sensitivity);
        break;
      case 'trail':
        this.applyTrail();
        break;
      case 'particles':
        this.particles.setCount(Math.round(s.particles));
        this.visual.setParticles(this.particles);
        break;
      case 'volume':
        this.audio.setVolume(s.volume);
        this.audio.setMuted(s.volume <= 0.001);
        break;
      case 'speed':
        // aplicado no relógio do loop
        break;
      default:
        break;
    }
  }

  /**
   * O rastro tem um valor por modo (cada um pede uma memória diferente) e o
   * slider ajusta em torno dele em vez de substituí-lo.
   */
  private applyTrail(): void {
    const base = MODES[this.mode].trail;
    this.visual.setTrail(Math.min(0.985, base * (0.35 + 0.75 * this.ui.settings.trail)));
  }

  // ------------------------------------------------------------------ loop

  private startLoop(): void {
    this.last = performance.now();
    const tick = (now: number): void => {
      this.raf = requestAnimationFrame(tick);
      this.frame += 1;
      this.update(now);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private update(now: number): void {
    const raw = Math.min(Math.max((now - this.last) / 1000, 0.0001), 0.05);
    this.last = now;
    this.fps += (1 / raw - this.fps) * 0.06;

    const dt = raw * this.ui.settings.speed;

    if (!this.paused) {
      this.breathing.update(raw);

      if (this.useCamera) {
        this.tracker.detect(now);
        this.hand = this.analyzer.update(this.tracker.landmarks, raw, window.innerWidth / window.innerHeight);
      } else if (this.virtualActive) {
        this.hand = this.virtualHand.update(raw);
      }

      // Atividade: mistura do movimento da mão com a velocidade da respiração.
      // Serve para o campo "acordar" com gesto e "dormir" quando você para.
      const breathVel = Math.abs(this.breathing.value - this.lastBreath) / Math.max(raw, 0.001);
      this.lastBreath = this.breathing.value;
      const target = Math.min(1, this.hand.speed * 1.35 + breathVel * 0.55);
      this.activity += (target - this.activity) * (target > this.activity ? 0.12 : 0.03);

      this.field.update(dt, this.hand, this.breathing.value, this.activity);
      this.particles.step(dt, this.field, this.hand);
      this.visual.updateParticles();
    }

    this.visual.render(raw, {
      breath: this.breathing.value,
      activity: this.activity,
      compression: this.field.compression,
      swirl: this.field.swirl,
      hand: this.hand,
      paused: this.paused,
    });

    this.audioClock += raw;
    if (this.audioClock > 1 / 12) {
      this.audioClock = 0;
      this.audio.update({
        openness: this.hand.openness,
        speed: this.hand.speed,
        activity: this.activity,
        breath: this.breathing.value,
        modeIndex: MODES[this.mode].index - 1,
      });
    }

    this.uiClock += raw;
    if (this.uiClock > 1 / 8) {
      this.uiClock = 0;
      this.ui.setHand(this.hand, this.handLabel());
      this.ui.setFps(this.fps);
    }
  }

  private handLabel(): string {
    if (!this.useCamera && this.virtualActive) return 'ponteiro';
    if (!this.hand.detected) return 'sem mão';
    if (this.hand.openness > 0.66) return 'mão aberta';
    if (this.hand.openness < 0.34) return 'punho';
    return 'campo';
  }

  // -------------------------------------------------------------- controles

  private togglePause(): boolean {
    this.paused = !this.paused;
    return this.paused;
  }

  private toggleMute(): boolean {
    const muted = this.audio.toggleMuted();
    return !muted;
  }

  private async toggleCamera(): Promise<boolean> {
    if (this.useCamera) {
      this.tracker.stop();
      this.useCamera = false;
      this.virtualHand.attach();
      this.virtualActive = true;
      this.ui.setStatus({ state: 'virtual', message: 'ponteiro', fps: 0, hands: 0 });
      return true;
    }

    this.ui.setStatus({ state: 'loading', message: 'iniciando câmera', fps: 0, hands: 0 });
    try {
      await this.tracker.start();
      this.virtualHand.detach();
      this.virtualActive = false;
      this.useCamera = true;
      return true;
    } catch {
      this.virtualHand.attach();
      this.virtualActive = true;
      return false;
    }
  }

  private toggleFullscreen(): void {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen().catch(() => undefined);
  }

  private onTrackerStatus(status: TrackerStatus): void {
    this.ui.setStatus(status);
  }

  // ------------------------------------------------------------------ ciclo

  resize(): void {
    this.visual.resize();
  }

  /** Chamado quando a aba volta ao foco: evita um dt absurdo no próximo frame. */
  resyncClock(): void {
    this.last = performance.now();
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.tracker.dispose();
    this.virtualHand.detach();
    this.virtualActive = false;
    this.audio.dispose();
    this.visual.dispose();
  }
}

/** Cópia do preset com os ganhos de força escalados pela intensidade. */
function scaled(params: FieldParams, k: number): FieldParams {
  return {
    ...params,
    attract: params.attract * k,
    repel: params.repel * k,
    vortex: params.vortex * (0.6 + 0.4 * k),
    flow: params.flow * (0.7 + 0.3 * k),
  };
}
