/**
 * GLSL do campo visual — GLSL ES 1.0, sem post-processing.
 *
 * Duas peças, nada além disso:
 *  1. `fade*` — véu preto translúcido desenhado ANTES das partículas a cada
 *     quadro. Ele baixa o brilho de tudo que já está na tela, então o rastro
 *     das partículas morre devagar. É a persistência de quadro substituindo um
 *     bloom pass: custo de um quad, resultado hipnótico.
 *  2. `particle*` — sprites aditivos. Aditivo + véu lento = energia acumulando
 *     onde há movimento e dissolvendo onde não há, como gás ionizado.
 *
 * A paleta vai de azul profundo a branco conforme a energia que a simulação
 * escreveu em `aEnergy`. Nada de cor por material: a energia é o único sinal.
 */

export const particleVertex = /* glsl */ `
precision highp float;

uniform float uTime;        // segundos acumulados; congela na pausa
uniform float uPixelRatio;  // gl_PointSize é em pixels físicos do buffer
uniform float uSize;        // escala global do sprite (UI: intensidade)
uniform vec3 uHand;         // centro da palma em espaço de mundo
uniform float uActivity;    // 0..1 energia global do campo neste instante
uniform float uCompression; // 0..1 punho comprimindo o campo inteiro
uniform float uSwirl;       // rotação acumulada, em radianos
uniform float uSpiral;      // torção estática por raio: desenha os braços

attribute float aSeed;      // semente estável: fase e frequência próprias
attribute float aSize;      // tamanho relativo de cada partícula
attribute float aEnergy;    // 0..1 energia que a simulação acumulou

varying float vEnergy;
varying float vSeed;

void main() {
  // --- pose do campo -----------------------------------------------------
  // Compressão e giro são aplicados aqui, na GPU, e não como força na
  // simulação. É o que permite o punho "apertar" a nebulosa inteira sem
  // destruir a estrutura: a topologia é preservada, só a escala muda.
  vec3 p = position;
  p *= 1.0 - 0.62 * uCompression;

  float rxz = length(p.xz);
  float angle = uSwirl + uSpiral * (1.5 / (0.9 + rxz));
  float ca = cos(angle);
  float sa = sin(angle);
  p.xz = vec2(p.x * ca - p.z * sa, p.x * sa + p.z * ca);

  // Posição em mundo para comparar com a mão; view para a perspectiva.
  vec4 worldPosition = modelMatrix * vec4(p, 1.0);
  vec4 mvPosition = viewMatrix * worldPosition;

  // Cintilação lenta: frequências de ~0.55 a ~1.45 rad/s (períodos de 4 a 11 s)
  // e fase por semente. Rápido demais viraria pisca-pisca; assim o campo inteiro
  // parece respirar em vez de cintilar em sincronia.
  float twinkle = 0.78 + 0.22 * sin(uTime * (0.55 + aSeed * 0.9) + aSeed * 43.0);

  // Atividade infla um pouco os sprites: gesto rápido adensa o campo.
  // A compressão também: o mesmo número de partículas num volume menor é luz
  // concentrada, então o núcleo acende sozinho conforme fecha.
  float growth = (0.88 + 0.34 * uActivity) * (1.0 + 0.55 * uCompression);

  // Halo local ao redor da mão, de graça, no vertex shader.
  // smoothstep com bordas crescentes (0 -> 2.6) porque a ordem invertida é
  // indefinida em GLSL.
  float handDistance = distance(worldPosition.xyz, uHand);
  float lift = 1.0 + 0.5 * (1.0 - smoothstep(0.0, 2.6, handDistance));

  // Dividir por -z mantém a escala coerente com o dolly da câmera.
  gl_PointSize = aSize * uSize * uPixelRatio * twinkle * growth * lift / max(-mvPosition.z, 0.001);
  gl_PointSize = clamp(gl_PointSize, 0.5, 48.0);

  vEnergy = clamp(aEnergy + uActivity * 0.12, 0.0, 1.0);
  vSeed = aSeed;

  gl_Position = projectionMatrix * mvPosition;
}
`;

export const particleFragment = /* glsl */ `
precision highp float;

varying float vEnergy;
varying float vSeed;

void main() {
  // Sprite circular: gl_PointCoord vai de 0..1; d normalizado é 0 no centro
  // e 1 na borda do disco.
  vec2 offset = gl_PointCoord - 0.5;
  float d = length(offset) * 2.0;

  // Fora do disco não existe quadrado: corta e deixa o fundo aparecer.
  if (d > 1.0) discard;

  // Núcleo nítido + halo largo. É essa soma que faz ler como estrela numa
  // nebulosa, e não como bolinha de partícula.
  float core = pow(1.0 - d, 2.5);
  float halo = pow(1.0 - d, 0.9) * 0.35;
  float shape = core + halo;

  // Azul profundo -> violeta -> ciano -> branco. Faixas com sobreposição curta
  // para que a transição seja contínua em vez de três degraus.
  // O "azul profundo" é mais claro do que a intuição pede: contra preto puro,
  // um azul escuro com alpha 0.4 simplesmente desaparece. A escuridão da cena
  // vem do véu de rastro, não da cor base.
  const vec3 DEEP_BLUE = vec3(0.09, 0.20, 0.62);
  const vec3 VIOLET    = vec3(0.44, 0.24, 0.90);
  const vec3 CYAN      = vec3(0.30, 0.82, 1.00);
  const vec3 WHITE     = vec3(0.96, 0.98, 1.00);

  vec3 color = mix(DEEP_BLUE, VIOLET, smoothstep(0.00, 0.40, vEnergy));
  color = mix(color, CYAN, smoothstep(0.36, 0.74, vEnergy));
  color = mix(color, WHITE, smoothstep(0.72, 1.00, vEnergy));

  // Alpha preso em 0.45..0.85. Com ~20k sprites aditivos, qualquer coisa acima
  // disso satura para branco em poucos quadros e o contemplativo vira estouro.
  float alpha = mix(0.45, 0.85, clamp(vEnergy * 0.8 + vSeed * 0.2, 0.0, 1.0));

  gl_FragColor = vec4(color * shape, alpha);
}
`;

export const fadeVertex = /* glsl */ `
precision highp float;

varying vec2 vUv;

void main() {
  vUv = uv;
  // PlaneGeometry(2, 2) já cobre o clip space inteiro: nenhuma matriz aqui.
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const fadeFragment = /* glsl */ `
precision highp float;

uniform vec3 uFadeColor;  // mesma cor do fundo do documento (#03040a)
uniform float uOpacity;   // calculado por quadro a partir do slider de rastro

varying vec2 vUv;

void main() {
  // As bordas desbotam mais rápido que o centro: o rastro nunca encosta na
  // moldura e o quadro ganha uma vinheta natural, sem pós-processo.
  float edge = smoothstep(0.15, 0.72, length(vUv - 0.5));
  float opacity = uOpacity * mix(0.55, 1.0, edge);

  gl_FragColor = vec4(uFadeColor, opacity);
}
`;
