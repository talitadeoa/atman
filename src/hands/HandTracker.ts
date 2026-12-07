import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import type { HandLandmarkerResult, NormalizedLandmark } from '@mediapipe/tasks-vision';
import type { TrackerStatus } from '../core/types';

/**
 * Câmera + HandLandmarker do MediaPipe.
 *
 * Responsabilidade única: entregar `landmarks` crus e um `status` honesto.
 * Nenhuma suavização, nenhuma métrica — quem faz isso é o GestureAnalyzer, o
 * que permite trocar a fonte (câmera, mouse, gravação) sem tocar no resto.
 *
 * Os assets vêm de `public/mediapipe/` quando existem (npm run assets) e só
 * caem para a CDN se a sonda local falhar: offline first, mas sem quebrar
 * quem esqueceu o script.
 */

const DEFAULT_ASSET_BASE = './mediapipe';
const WASM_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const MODEL_CDN =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

/**
 * Arquivo que o FilesetResolver carrega para um diretório de wasm válido.
 * Sondar o diretório não serve: servidor estático não lista pasta, então
 * testa-se um arquivo real.
 */
const WASM_PROBE_FILE = 'vision_wasm_internal.wasm';
const MODEL_FILE = 'hand_landmarker.task';
/** um HEAD pendurado travaria o boot; 2.5s já cobre rede doméstica ruim */
const PROBE_TIMEOUT_MS = 2500;

/** teto de detecção: o MediaPipe não precisa de 60Hz, e o wasm custa caro */
const DETECT_INTERVAL_MS = 1000 / 30;
const FPS_ALPHA = 0.1;
/** o HUD precisa de fps vivo, mas não de um evento por quadro */
const FPS_EMIT_MS = 1000;

type VisionFileset = Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>;

const toAbsolute = (path: string): string => new URL(path, document.baseURI).href;

export class HandTracker {
  status: TrackerStatus = { state: 'idle', message: 'inativo', fps: 0, hands: 0 };
  onStatusChange?: (s: TrackerStatus) => void;
  landmarks: NormalizedLandmark[][] | null = null;

  private readonly video: HTMLVideoElement;
  private landmarker: HandLandmarker | null = null;
  private stream: MediaStream | null = null;
  private disposed = false;
  /** erro em tempo de execução: não adianta insistir a cada quadro */
  private failed = false;

  private lastDetectMs = Number.NEGATIVE_INFINITY;
  private lastVideoTime = -1;
  /** o MediaPipe exige timestamp estritamente crescente, para sempre */
  private lastTimestamp = 0;
  private lastEmitMs = 0;

  constructor(video: HTMLVideoElement) {
    this.video = video;
  }

  async init(assetBase: string = DEFAULT_ASSET_BASE): Promise<void> {
    if (this.disposed) throw new Error('HandTracker já foi descartado');
    if (this.landmarker) return;

    this.setStatus('loading', 'carregando modelo de mão…');

    try {
      const [wasmBase, model] = await Promise.all([
        this.resolveWasmBase(assetBase),
        this.resolveModel(assetBase),
      ]);
      const fileset = await FilesetResolver.forVisionTasks(wasmBase);
      this.landmarker = await this.createLandmarker(fileset, model);
      this.failed = false;
      this.setStatus('ready', 'modelo pronto');
    } catch (err) {
      this.setStatus('error', 'não foi possível carregar o rastreamento de mão');
      throw err;
    }
  }

  async start(): Promise<void> {
    if (this.disposed) throw new Error('HandTracker já foi descartado');
    if (!this.landmarker) throw new Error('chame init() antes de start()');
    if (this.stream) return;

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      this.setStatus('error', 'câmera exige https ou localhost');
      throw new Error('getUserMedia indisponível neste contexto');
    }

    this.setStatus('loading', 'pedindo acesso à câmera…');

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      });
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      const denied = name === 'NotAllowedError' || name === 'SecurityError';
      this.setStatus(denied ? 'denied' : 'error', denied ? 'acesso à câmera negado' : 'câmera indisponível');
      throw err;
    }

    this.stream = stream;
    this.video.srcObject = stream;
    this.video.muted = true; // autoplay sem gesto do usuário depende disto
    try {
      await this.video.play();
    } catch {
      // autoplay bloqueado: o stream já está vivo, o primeiro detect() lê assim
      // que houver um frame; não é motivo para derrubar o rastreamento
    }

    this.lastVideoTime = -1;
    this.lastDetectMs = Number.NEGATIVE_INFINITY;
    this.lastTimestamp = Math.max(this.lastTimestamp, Math.round(performance.now()));
    this.setStatus('ready', 'rastreando');
  }

  stop(): void {
    this.releaseStream();
    this.landmarks = null;
    if (!this.disposed) this.setStatus('stopped', 'câmera parada');
  }

  /** Chamar no loop de animação; o throttle de ~30Hz é interno. */
  detect(nowMs: number): void {
    const landmarker = this.landmarker;
    if (!landmarker || this.disposed || this.failed) return;
    if (!this.stream) return;
    if (this.video.readyState < 2) return;
    if (nowMs - this.lastDetectMs < DETECT_INTERVAL_MS) return;

    const videoTime = this.video.currentTime;
    if (videoTime === this.lastVideoTime) return;
    this.lastVideoTime = videoTime;

    const timestamp = Math.max(Math.round(nowMs), this.lastTimestamp + 1);
    this.lastTimestamp = timestamp;

    let result: HandLandmarkerResult;
    try {
      result = landmarker.detectForVideo(this.video, timestamp);
    } catch {
      // wasm quebrado não se conserta no próximo quadro: desliga e avisa
      this.failed = true;
      this.landmarks = null;
      this.status.hands = 0;
      this.setStatus('error', 'falha no rastreamento de mão');
      return;
    }

    const frameMs = nowMs - this.lastDetectMs;
    this.lastDetectMs = nowMs;

    const hands = result.landmarks && result.landmarks.length > 0 ? result.landmarks : null;
    this.landmarks = hands;

    const count = hands ? hands.length : 0;
    const handsChanged = count !== this.status.hands;
    this.status.hands = count;

    if (Number.isFinite(frameMs) && frameMs > 0) {
      const instantFps = 1000 / frameMs;
      this.status.fps =
        this.status.fps > 0 ? this.status.fps + FPS_ALPHA * (instantFps - this.status.fps) : instantFps;
    }

    if (handsChanged || nowMs - this.lastEmitMs >= FPS_EMIT_MS) this.emitStatus(nowMs);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.releaseStream();

    const landmarker = this.landmarker;
    this.landmarker = null;
    if (landmarker) {
      try {
        landmarker.close();
      } catch {
        // fechar um wasm já morto não é problema de ninguém
      }
    }

    this.landmarks = null;
    this.status.fps = 0;
    this.status.hands = 0;
    this.setStatus('stopped', 'rastreamento encerrado');
  }

  private async createLandmarker(fileset: VisionFileset, modelAssetPath: string): Promise<HandLandmarker> {
    const options = (delegate: 'GPU' | 'CPU') => ({
      baseOptions: { modelAssetPath, delegate },
      runningMode: 'VIDEO' as const,
      numHands: 2,
      // limiares medianos: presença e rastreamento contínuos, sem exigir mão
      // perfeita (a suavização já cuida do ruído que sobra)
      minHandDetectionConfidence: 0.5,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    try {
      return await HandLandmarker.createFromOptions(fileset, options('GPU'));
    } catch {
      // GPU não existe em todo navegador/driver; CPU é mais lento, mas sempre há
      return await HandLandmarker.createFromOptions(fileset, options('CPU'));
    }
  }

  private async resolveWasmBase(assetBase: string): Promise<string> {
    const local = toAbsolute(`${assetBase}/wasm`);
    if (await this.probe(`${local}/${WASM_PROBE_FILE}`)) return local;
    return WASM_CDN;
  }

  private async resolveModel(assetBase: string): Promise<string> {
    const local = toAbsolute(`${assetBase}/${MODEL_FILE}`);
    if (await this.probe(local)) return local;
    return MODEL_CDN;
  }

  /** HEAD com timeout: melhor descobrir em 2.5s que faltou o asset que em 30s */
  private async probe(url: string): Promise<boolean> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
    try {
      const response = await fetch(url, { method: 'HEAD', signal: controller.signal, cache: 'no-store' });
      return response.ok;
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  }

  private releaseStream(): void {
    const stream = this.stream;
    this.stream = null;
    if (stream) for (const track of stream.getTracks()) track.stop();
    if (this.video.srcObject) this.video.srcObject = null;
  }

  private setStatus(state: TrackerStatus['state'], message: string): void {
    this.status.state = state;
    this.status.message = message;
    this.emitStatus();
  }

  /** cópia: quem consome guarda o retrato do momento, não mexe no estado vivo */
  private emitStatus(nowMs?: number): void {
    if (nowMs !== undefined) this.lastEmitMs = nowMs;
    const listener = this.onStatusChange;
    if (listener) listener({ ...this.status });
  }
}
