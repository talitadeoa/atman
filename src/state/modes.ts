import type { ModeConfig, ModeId } from '../core/types';

/**
 * Os três modos são presets do MESMO motor de partículas.
 *
 * A diferença entre Convergência e Expansão não é código: é o balanço entre
 * atrator, repulsor, vórtice e contenção. Isso mantém uma única superfície de
 * comportamento para evoluir — um quarto modo é só mais um objeto aqui.
 */
export const MODES: Record<ModeId, ModeConfig> = {
  convergence: {
    id: 'convergence',
    index: 1,
    name: 'Convergência',
    hint: 'feche a mão e conduza o campo ao núcleo',
    params: {
      attract: 5.6,
      repel: 2.4,
      vortex: 0.42,
      flow: 0.5,
      radial: -0.12,
      damping: 0.986,
      maxSpeed: 6.5,
      containment: 1.25,
      radius: 2.6,
    },
    breath: { inhale: 4, holdTop: 1, exhale: 6, holdBottom: 1 },
    camera: { distance: 6.2, fov: 52 },
    trail: 0.9,
  },

  expansion: {
    id: 'expansion',
    index: 2,
    name: 'Expansão',
    hint: 'abra a mão e deixe o campo respirar',
    params: {
      attract: 2.2,
      repel: 4.8,
      vortex: 0.6,
      flow: 1.25,
      radial: 0.3,
      damping: 0.975,
      maxSpeed: 8,
      containment: 0.95,
      radius: 3.3,
    },
    breath: { inhale: 5, holdTop: 0.5, exhale: 7, holdBottom: 0.5 },
    camera: { distance: 7.6, fov: 58 },
    trail: 0.86,
  },

  equilibrium: {
    id: 'equilibrium',
    index: 3,
    name: 'Equilíbrio',
    hint: 'fique imóvel e sustente a suspensão',
    params: {
      attract: 3.4,
      repel: 2.9,
      vortex: 0.72,
      flow: 0.85,
      radial: 0.02,
      damping: 0.991,
      maxSpeed: 4.5,
      containment: 1.4,
      radius: 2.9,
    },
    breath: { inhale: 4, holdTop: 4, exhale: 4, holdBottom: 4 },
    camera: { distance: 6.8, fov: 50 },
    trail: 0.93,
  },
};

export const MODE_ORDER: ModeId[] = ['convergence', 'expansion', 'equilibrium'];

export function modeByIndex(i: number): ModeId {
  return MODE_ORDER[((i % MODE_ORDER.length) + MODE_ORDER.length) % MODE_ORDER.length];
}
