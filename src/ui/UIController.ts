import type { HandSample, ModeId, TrackerStatus } from '../core/types';

export interface UISettings {
  /** escala visual e força aparente do campo */
  intensity: number;
  /** ganho da métrica de abertura da mão */
  sensitivity: number;
  /** multiplicador do tempo da simulação */
  speed: number;
  /** 0..1 persistência de quadro */
  trail: number;
  /** quantidade de partículas */
  particles: number;
  /** 0..1 volume master do áudio */
  volume: number;
}

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} não encontrado no documento`);
  return el as T;
};

/**
 * Toda a superfície de controle. Deliberadamente burra: lê eventos, valida
 * faixas, emite callbacks e reflete estado — nunca toca no motor de partículas.
 * Isso permite trocar a UI (ou rodar sem ela) sem tocar na experiência.
 */
export class UIController {
  readonly settings: UISettings = {
    intensity: 1,
    sensitivity: 1,
    speed: 1,
    trail: 0.62,
    particles: 18000,
    volume: 0.35,
  };

  onStart?: () => void;
  onModeChange?: (id: ModeId) => void;
  onSettingsChange?: (settings: UISettings, key: keyof UISettings) => void;
  onTogglePause?: () => boolean;
  onToggleMute?: () => boolean;
  onToggleCamera?: () => void | Promise<void>;
  onFullscreen?: () => void;

  private veil = $<HTMLDivElement>('veil');
  private panel = $<HTMLDivElement>('panel');
  private hud = $<HTMLDivElement>('hud');
  private dot = $<HTMLSpanElement>('dot');
  private hudText = $<HTMLSpanElement>('hud-text');
  private hint = $<HTMLParagraphElement>('hint');
  private gear = $<HTMLButtonElement>('gear');
  private fpsEl = $<HTMLSpanElement>('fps');
  private stateEl = $<HTMLSpanElement>('tracker-state');
  private pauseBtn = $<HTMLButtonElement>('t-pause');
  private muteBtn = $<HTMLButtonElement>('t-mute');
  private camBtn = $<HTMLButtonElement>('t-cam');

  private hintTimer = 0;
  private firstStart = true;

  constructor() {
    $<HTMLButtonElement>('enter').addEventListener('click', () => this.start());

    this.gear.addEventListener('click', () => this.togglePanel());
    $<HTMLButtonElement>('close-panel').addEventListener('click', () => this.togglePanel(false));

    for (const btn of this.panel.querySelectorAll<HTMLButtonElement>('.mode')) {
      btn.addEventListener('click', () => {
        const id = btn.dataset['mode'] as ModeId | undefined;
        if (id) this.onModeChange?.(id);
      });
    }

    this.bindSlider('s-intensity', 'intensity');
    this.bindSlider('s-sensitivity', 'sensitivity');
    this.bindSlider('s-speed', 'speed');
    this.bindSlider('s-trail', 'trail');
    this.bindSlider('s-particles', 'particles');
    this.bindSlider('s-volume', 'volume');

    this.pauseBtn.addEventListener('click', () => {
      const paused = this.onTogglePause?.() ?? false;
      this.pauseBtn.textContent = paused ? 'retomar' : 'pausar';
      this.pauseBtn.classList.toggle('on', paused);
    });

    this.muteBtn.addEventListener('click', () => {
      const on = this.onToggleMute?.() ?? false;
      this.muteBtn.classList.toggle('on', on);
    });

    this.camBtn.addEventListener('click', () => {
      // O estado do botão vem do TrackerStatus, não do retorno: a câmera é async.
      void this.onToggleCamera?.();
    });

    $<HTMLButtonElement>('t-full').addEventListener('click', () => this.onFullscreen?.());

    window.addEventListener('keydown', (e) => this.onKey(e));
  }

  /** Remove o véu de entrada. Só deve ser chamado daqui — o áudio depende do gesto. */
  private start(): void {
    if (!this.firstStart) return;
    this.firstStart = false;
    this.veil.classList.add('gone');
    this.showHint(9000);
    this.setHud(true);
    this.onStart?.();
  }

  private bindSlider(id: string, key: keyof UISettings): void {
    const input = $<HTMLInputElement>(id);
    input.addEventListener('input', () => {
      const value = Number(input.value);
      if (!Number.isFinite(value)) return;
      this.settings[key] = value;
      this.onSettingsChange?.(this.settings, key);
    });
  }

  private onKey(e: KeyboardEvent): void {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

    switch (e.key) {
      case '1':
        this.onModeChange?.('convergence');
        break;
      case '2':
        this.onModeChange?.('expansion');
        break;
      case '3':
        this.onModeChange?.('equilibrium');
        break;
      case ' ':
        e.preventDefault();
        this.pauseBtn.click();
        break;
      case 's':
      case 'S':
        this.togglePanel();
        break;
      case 'm':
      case 'M':
        this.muteBtn.click();
        break;
      case 'c':
      case 'C':
        this.camBtn.click();
        break;
      case 'f':
      case 'F':
        this.onFullscreen?.();
        break;
      default:
        break;
    }
  }

  private togglePanel(force?: boolean): void {
    const open = force ?? !this.panel.classList.contains('open');
    this.panel.classList.toggle('open', open);
    this.panel.setAttribute('aria-hidden', String(!open));
    this.gear.setAttribute('aria-expanded', String(open));
  }

  private showHint(ms: number): void {
    this.hint.classList.add('on');
    window.clearTimeout(this.hintTimer);
    this.hintTimer = window.setTimeout(() => this.hint.classList.remove('on'), ms);
  }

  setHud(visible: boolean): void {
    this.hud.classList.toggle('on', visible);
  }

  /** Alinha o slider com a contagem que o dispositivo aguenta (decidida no boot). */
  syncParticleCount(n: number): void {
    this.settings.particles = n;
    $<HTMLInputElement>('s-particles').value = String(n);
  }

  /** Reflete o modo ativo nos botões e devolve ao usuário o que ele escolheu. */
  setMode(id: ModeId, name: string): void {
    for (const btn of this.panel.querySelectorAll<HTMLButtonElement>('.mode')) {
      btn.classList.toggle('active', btn.dataset['mode'] === id);
    }
    this.showHint(0);
    this.hint.textContent = `modo ${name.toLowerCase()} · ${this.modeHint(id)}`;
    this.showHint(4200);
  }

  private modeHint(id: ModeId): string {
    switch (id) {
      case 'convergence':
        return 'feche a mão para concentrar';
      case 'expansion':
        return 'abra a mão para dispersar';
      case 'equilibrium':
        return 'fique imóvel';
    }
  }

  /**
   * Indicador mínimo: um ponto cujo tamanho segue a abertura da mão. É a única
   * representação do corpo na tela — mostra que o rastreio está vivo sem
   * exibir a imagem da câmera.
   */
  setHand(hand: HandSample, trackingLabel: string): void {
    this.dot.classList.toggle('off', !hand.detected);
    this.dot.style.setProperty('--o', (0.45 + hand.openness * 1.5).toFixed(3));
    this.hudText.textContent = trackingLabel;
  }

  setStatus(status: TrackerStatus): void {
    this.stateEl.textContent = status.message || status.state;
    this.fpsEl.textContent = status.fps > 0 ? `${Math.round(status.fps)} fps` : '—';
    this.camBtn.classList.toggle('on', status.state === 'ready');
    if (status.state === 'denied' || status.state === 'error') {
      this.hudText.textContent = status.message.toLowerCase();
    }
  }

  setFps(fps: number): void {
    this.fpsEl.textContent = `${Math.round(fps)} fps`;
  }
}
