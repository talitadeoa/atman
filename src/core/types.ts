/**
 * ATMAN — contrato compartilhado entre todos os módulos.
 *
 * Este arquivo é a fonte única de verdade das interfaces. Os módulos não
 * conhecem uns aos outros: HandTracker produz landmarks, GestureAnalyzer
 * produz HandSample, ForceField produz FieldParams, ParticleEngine consome
 * ambos, VisualEngine só desenha. Qualquer subsistema pode ser trocado desde
 * que respeite estas formas.
 */

export type Handedness = 'Left' | 'Right' | 'Unknown';

/**
 * Leitura contínua de uma mão, já normalizada e suavizada.
 * Todas as grandezas escalares vivem em 0..1 para que o mapeamento para
 * forças seja independente de pessoa, distância da câmera e resolução.
 */
export interface HandSample {
  /** falso quando nenhuma mão está no quadro; os demais campos ficam no último valor válido */
  detected: boolean;

  /** posição do centro da palma no espaço de mundo do Three.js */
  x: number;
  y: number;
  z: number;

  /** velocidade em unidades de mundo por segundo (já filtrada) */
  vx: number;
  vy: number;
  vz: number;

  /** 0 parada .. 1 em movimento rápido */
  speed: number;

  /** 0 punho fechado .. 1 mão bem aberta (métrica contínua, não classificador) */
  openness: number;

  /** 0 polegar encostado no indicador .. 1 totalmente afastados */
  pinch: number;

  /** 0 dedos colados .. 1 dedos totalmente esparramados */
  spread: number;

  /** 0 movimento constante .. 1 mão imóvel por alguns segundos */
  stillness: number;

  handedness: Handedness;
}

/** Estado neutro usado antes da primeira detecção / fallback. */
export const REST_HAND: HandSample = {
  detected: false,
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  speed: 0,
  openness: 0.5,
  pinch: 0.5,
  spread: 0.5,
  stillness: 1,
  handedness: 'Unknown',
};

/**
 * Parâmetros do campo de forças. São os únicos números que a simulação lê:
 * os modos definem alvos, o ForceField interpola, os gestos modulam.
 */
export interface FieldParams {
  /** ganho do atrator situado na mão (punho fechado) */
  attract: number;
  /** ganho do repulsor situado na mão (mão aberta) */
  repel: number;
  /** torção em torno do eixo Y, dá a estrutura espiral/nebular */
  vortex: number;
  /** ganho do flow field procedural */
  flow: number;
  /** força radial: positiva expande, negativa converge */
  radial: number;
  /** amortecimento por passo (0..1); 1 = sem atrito */
  damping: number;
  /** teto de velocidade para estabilidade numérica */
  maxSpeed: number;
  /** força que devolve partículas ao volume útil */
  containment: number;
  /** raio do volume de contenção */
  radius: number;
}

export const DEFAULT_FIELD: FieldParams = {
  attract: 6,
  repel: 4,
  vortex: 0.9,
  flow: 0.8,
  radial: 0,
  damping: 0.965,
  maxSpeed: 7,
  containment: 0.8,
  radius: 4.2,
};

/** Ciclo respiratório em segundos. */
export interface BreathConfig {
  inhale: number;
  holdTop: number;
  exhale: number;
  holdBottom: number;
}

export type ModeId = 'convergence' | 'expansion' | 'equilibrium';

export interface ModeConfig {
  id: ModeId;
  /** rótulo numérico exibido: 01, 02, 03 */
  index: number;
  name: string;
  hint: string;
  params: FieldParams;
  breath: BreathConfig;
  camera: { distance: number; fov: number };
  /** persistência de quadro 0..1 (1 = rastro eterno, 0 = tela limpa) */
  trail: number;
}

/** Estatísticas de rastreamento expostas à UI. */
export interface TrackerStatus {
  state: 'idle' | 'loading' | 'ready' | 'denied' | 'error' | 'stopped' | 'virtual';
  message: string;
  fps: number;
  hands: number;
}
