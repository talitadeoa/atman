/**
 * VisualEngine — tudo que o usuário vê, nada que ele decide.
 *
 * O motor não conhece simulação, gestos nem UI: recebe arrays já prontos
 * (compartilhados, sem cópia) e um `VisualInput` por quadro. Trocar a estética
 * é trocar este arquivo.
 *
 * A técnica é persistência de quadro, não bloom pass:
 *  1. um quad preto translúcido (blending normal) apaga o passado aos poucos;
 *  2. as partículas são desenhadas por cima com blending aditivo.
 * `autoClear = false` é o que permite o passo 1 existir. Custo praticamente
 * zero e nenhum `EffectComposer`.
 */

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  Mesh,
  NormalBlending,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
} from 'three';
import type { HandSample } from '../core/types';
import { fadeFragment, fadeVertex, particleFragment, particleVertex } from './shaders';

export interface VisualInput {
  /** 0 expirado .. 1 inspirado */
  breath: number;
  /** 0..1 energia global do campo */
  activity: number;
  /** 0..1 compressão do campo pelo punho (escala radial) */
  compression: number;
  /** rotação acumulada do campo, em radianos */
  swirl: number;
  hand: HandSample;
  paused: boolean;
}

/** Arrays do ParticleEngine. São compartilhados, não copiados. */
export interface ParticleSource {
  positions: Float32Array;
  energy: Float32Array;
  sizes: Float32Array;
  seeds: Float32Array;
}

/** Fundo do documento; o véu desbota PARA esta cor, então precisa ser a mesma. */
const BACKGROUND = 0x03040a;

/**
 * uSize base: aSize = 1 rende ~1.8px CSS na distância padrão de câmera.
 * Partículas pequenas e densas — é o que dá textura de nebulosa em vez de
 * confete.
 */
const BASE_POINT_SIZE = 23;

/** trail = 1 → o véu some quase por completo (rastro longo); trail = 0 → limpa. */
const FADE_FLOOR = 0.015;
const FADE_CEIL = 1;
const TRAIL_CURVE = 2.5;

/** Quanto do deslocamento da mão a câmera acompanha. Sutil de propósito. */
const HAND_PARALLAX = 0.08;

/** Fração da distância que a inspiração aproxima a câmera. */
const BREATH_DOLLY = 0.06;

/** Com a mão fora do quadro o halo local precisa desligar: manda-se longe. */
const HAND_ABSENT_Z = 1000;

/**
 * dt máximo aceito. Aba em background acumula segundos de dt; sem esse teto o
 * primeiro quadro de volta daria um salto de tempo e um clarão de rastro.
 */
const MAX_DELTA = 0.05;

/** Teto de pixelRatio: acima de 2 o custo de fill sobe sem ganho visível. */
const MAX_PIXEL_RATIO = 2;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export class VisualEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: WebGLRenderer;
  private readonly camera: PerspectiveCamera;

  /** Cena do véu: desenhada primeiro, sempre com blending normal. */
  private readonly fadeScene = new Scene();
  private readonly fadeGeometry = new PlaneGeometry(2, 2);
  private readonly uFadeColor = { value: new Vector3(0x03 / 255, 0x04 / 255, 0x0a / 255) };
  private readonly uOpacity = { value: 0 };
  private readonly fadeMaterial: ShaderMaterial;
  private readonly fadeMesh: Mesh;

  /** Cena do campo: partículas aditivas por cima do véu. */
  private readonly fieldScene = new Scene();
  private readonly uTime = { value: 0 };
  private readonly uPixelRatio = { value: 1 };
  private readonly uSize = { value: BASE_POINT_SIZE };
  private readonly uHand = { value: new Vector3(0, 0, HAND_ABSENT_Z) };
  private readonly uActivity = { value: 0 };
  private readonly uCompression = { value: 0 };
  private readonly uSwirl = { value: 0 };
  private readonly uSpiral = { value: 0.13 };
  private geometry: BufferGeometry | null = null;
  private points: Points | null = null;
  private material: ShaderMaterial | null = null;
  /** Buffers que a simulação reescreve; guardados para não fazer lookup por string. */
  private dynamicAttributes: BufferAttribute[] = [];

  private time = 0;
  private trail = 0.9;
  private particleScale = 1;

  /** Alvos pedidos pela UI/modos; a câmera persegue sem saltos. */
  private targetDistance = 6.8;
  private targetFov = 52;
  private distance = 6.8;
  private fov = 52;

  /** Deslocamento suavizado de parallax (reutilizado: nada de alocar por quadro). */
  private readonly parallax = new Vector3();

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    // antialias desligado: sprites aditivos não têm aresta para suavizar e o
    // multisample só custaria fill rate.
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.autoClear = false; // o véu é quem decide o que sobrevive
    this.renderer.setClearColor(BACKGROUND, 1);

    this.camera = new PerspectiveCamera(this.fov, 1, 0.1, 200);
    this.camera.position.set(0, 0, this.distance);

    // Cor do véu como valores de exibição: o fragment escreve direto no
    // framebuffer, sem conversão de espaço de cor, então 3/255 é 3/255 mesmo.
    this.fadeMaterial = new ShaderMaterial({
      vertexShader: fadeVertex,
      fragmentShader: fadeFragment,
      uniforms: {
        uFadeColor: this.uFadeColor,
        uOpacity: this.uOpacity,
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: NormalBlending,
    });

    this.fadeMesh = new Mesh(this.fadeGeometry, this.fadeMaterial);
    this.fadeMesh.frustumCulled = false;
    this.fadeScene.add(this.fadeMesh);

    this.resize();
  }

  /**
   * Aponta os attributes para os arrays do ParticleEngine. Nenhuma cópia por
   * quadro: a simulação escreve no mesmo Float32Array que a GPU lê.
   * Pode ser chamado de novo quando a contagem muda — a geometria anterior é
   * descartada.
   */
  setParticles(src: ParticleSource): void {
    this.releaseGeometry();

    const geometry = new BufferGeometry();

    const positions = new BufferAttribute(src.positions, 3);
    positions.setUsage(DynamicDrawUsage);
    const energy = new BufferAttribute(src.energy, 1);
    energy.setUsage(DynamicDrawUsage);
    const sizes = new BufferAttribute(src.sizes, 1);
    sizes.setUsage(DynamicDrawUsage);
    // Sementes nascem uma vez e nunca mudam: buffer estático.
    const seeds = new BufferAttribute(src.seeds, 1);

    geometry.setAttribute('position', positions);
    geometry.setAttribute('aEnergy', energy);
    geometry.setAttribute('aSize', sizes);
    geometry.setAttribute('aSeed', seeds);

    this.geometry = geometry;
    this.dynamicAttributes = [positions, energy, sizes];
    this.material ??= new ShaderMaterial({
      vertexShader: particleVertex,
      fragmentShader: particleFragment,
      uniforms: {
        uTime: this.uTime,
        uPixelRatio: this.uPixelRatio,
        uSize: this.uSize,
        uHand: this.uHand,
        uActivity: this.uActivity,
        uCompression: this.uCompression,
        uSwirl: this.uSwirl,
        uSpiral: this.uSpiral,
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: AdditiveBlending,
    });

    this.points = new Points(geometry, this.material);
    // As posições mudam na CPU a cada quadro: o bounding sphere da geometria
    // ficaria mentindo e a cena sumiria ao sair do frustum.
    this.points.frustumCulled = false;
    this.fieldScene.add(this.points);
  }

  /** Marca os buffers que a simulação reescreveu para subirem à GPU. */
  updateParticles(): void {
    for (const attribute of this.dynamicAttributes) attribute.needsUpdate = true;
  }

  render(dt: number, input: VisualInput): void {
    const step = Math.min(Math.max(dt, 0), MAX_DELTA);

    // Tempo congela na pausa: a cintilação para, a imagem fica viva.
    if (!input.paused) this.time += step;

    // Interpolação independente de fps (exponencial em vez de lerp fixo).
    const follow = 1 - Math.exp(-step * 2.5);

    // Parallax de 8% do deslocamento da mão: o campo ganha profundidade sem
    // que a câmera "siga" o gesto como um cursor.
    const handX = input.hand.detected ? input.hand.x * HAND_PARALLAX : 0;
    const handY = input.hand.detected ? input.hand.y * HAND_PARALLAX : 0;
    this.parallax.x += (handX - this.parallax.x) * follow;
    this.parallax.y += (handY - this.parallax.y) * follow;

    this.distance += (this.targetDistance - this.distance) * follow;
    this.fov += (this.targetFov - this.fov) * follow;

    // Inspiração aproxima a câmera: o campo parece encher o peito junto.
    const breath = clamp01(input.breath);
    const z = this.distance * (1 - BREATH_DOLLY * breath);
    this.camera.position.set(this.parallax.x, this.parallax.y, z);
    this.camera.lookAt(0, 0, 0);

    if (Math.abs(this.camera.fov - this.fov) > 0.001) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    this.uTime.value = this.time;
    this.uActivity.value = clamp01(input.activity);
    this.uCompression.value = clamp01(input.compression);
    this.uSwirl.value = input.swirl;
    this.uSize.value = BASE_POINT_SIZE * this.particleScale;
    if (input.hand.detected) {
      this.uHand.value.set(input.hand.x, input.hand.y, input.hand.z);
    } else {
      this.uHand.value.set(0, 0, HAND_ABSENT_Z);
    }

    // trail 1 = rastro quase eterno, 0 = tela limpa. A potência 2.5 concentra
    // a resolução útil no topo do slider, que é onde a diferença aparece.
    const fadePerFrame =
      FADE_FLOOR + (FADE_CEIL - FADE_FLOOR) * Math.pow(1 - this.trail, TRAIL_CURVE);
    // Normalizado para 60 fps: a 30 fps o véu precisa cobrir o dobro do tempo.
    this.uOpacity.value = 1 - Math.pow(1 - fadePerFrame, step * 60);

    this.renderer.render(this.fadeScene, this.camera);
    if (this.points) this.renderer.render(this.fieldScene, this.camera);
  }

  /** 0 = tela limpa a cada quadro, 1 = rastro quase permanente. */
  setTrail(v: number): void {
    this.trail = clamp01(v);
  }

  setParticleScale(v: number): void {
    this.particleScale = Math.max(0.05, v);
  }

  /** Alvos de câmera; a interpolação acontece em `render`. */
  setCamera(distance: number, fov: number): void {
    if (Number.isFinite(distance)) this.targetDistance = Math.min(Math.max(distance, 2), 40);
    if (Number.isFinite(fov)) this.targetFov = Math.min(Math.max(fov, 25), 90);
  }

  resize(): void {
    const width = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    const height = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);

    this.renderer.setPixelRatio(pixelRatio);
    // `false`: o CSS já define o tamanho do canvas, não mexer no estilo.
    this.renderer.setSize(width, height, false);
    this.uPixelRatio.value = pixelRatio;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    // Primeiro quadro (e todo resize) começa de um fundo conhecido, não de
    // lixo de memória de vídeo.
    this.renderer.clear();
  }

  dispose(): void {
    this.releaseGeometry();
    this.fieldScene.clear();

    if (this.material) {
      this.material.dispose();
      this.material = null;
    }

    this.fadeScene.remove(this.fadeMesh);
    this.fadeGeometry.dispose();
    this.fadeMaterial.dispose();

    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  /** Descarta só a geometria: o material é reaproveitado entre trocas de contagem. */
  private releaseGeometry(): void {
    if (this.points) {
      this.fieldScene.remove(this.points);
      this.points = null;
    }
    if (this.geometry) {
      this.geometry.dispose();
      this.geometry = null;
    }
    this.dynamicAttributes = [];
  }
}
