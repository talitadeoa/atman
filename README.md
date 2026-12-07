# ATMAN

Campo de partículas generativo controlado pela mão e pela respiração. A webcam
vira sensor, o gesto vira força, a força vira imagem e som. Nada sai do
dispositivo.

```bash
npm install
npm run dev      # http://localhost:5178
npm run assets   # opcional: runtime wasm + modelo locais, para uso offline
```

---

## O que você está vendo

Três modos, um único motor:

| Modo | Comportamento | Gesto dominante |
| --- | --- | --- |
| 01 Convergência | o campo adensa e cai no núcleo | punho fechado |
| 02 Expansão | o campo se abre e deriva | mão aberta |
| 03 Equilíbrio | suspensão dinâmica, quase parada | imobilidade |

Atalhos: `1` `2` `3` modos · `espaço` pausa · `s` ajustes · `m` som ·
`f` tela cheia · `c` câmera.

Sem webcam o app entra em **modo ponteiro**: mão aberta por padrão, botão
esquerdo pressionado = punho, roda do mouse ajusta a profundidade. Toda a
experiência funciona igual.

---

## Arquitetura

```
webcam ─▶ HandTracker ──▶ GestureAnalyzer ──▶ HandSample ──┐
             (21 landmarks)   (métricas 0..1)              │
                                                           ▼
                        BreathingEngine ──────────▶ ForceField
                                                    │  (ganhos, compressão, giro)
                                                    ▼
                                               ParticleEngine ──▶ VisualEngine
                                                                    (Points + GLSL)
                        HandSample ─────────────────────────────▶ AudioEngine
```

Cada módulo ignora a existência dos outros. O único acoplamento é
`src/core/types.ts`. Trocar o render, o áudio ou o rastreio não afeta o resto.

| Módulo | Responsabilidade |
| --- | --- |
| `hands/HandTracker` | câmera, MediaPipe, ciclo de vida das tracks |
| `hands/GestureAnalyzer` | landmarks → métricas contínuas e suavizadas |
| `hands/OneEuroFilter` | filtro temporal que preserva movimento rápido |
| `hands/VirtualHand` | fallback por ponteiro |
| `sim/ForceField` | dono dos parâmetros; interpola, modula, acumula giro |
| `sim/FlowField` | grade vetorial 3D de ruído, com média removida |
| `sim/ParticleEngine` | integração física, `Float32Array` planos |
| `render/VisualEngine` | Three.js, shaders, persistência de quadro |
| `audio/AudioEngine` | drone generativo em Web Audio puro |
| `state/BreathingEngine` | ciclo respiratório assimétrico |
| `ui/UIController` | eventos e DOM, zero lógica de domínio |
| `core/App` | relógio e fiação |

---

## As decisões que importam

### 1. O campo tem âncoras, e isso não é preguiça

Cada partícula nasce numa posição (`homeBuf`) e uma mola forte a mantém ali.
Forças e ruído só a **deslocam localmente**.

Cheguei nisso depois de ver o sistema degenerar três vezes, cada uma de um jeito
diferente:

- atrator pontual + atrito → **colapso num único pixel** (não existe órbita
  estável num sistema amortecido);
- vórtice com termo de cone → **anel fino** (esfera ∩ cone = circunferência);
- advecção pura → **filamento** (trajetórias convergem para as variedades
  invariantes do flow field).

Um sistema de partículas livre não faz uma nebulosa: ele encontra o atrator que
a matemática permitir. Com âncora, a topologia é estável por construção, e o
deslocamento provocado pelo gesto é o que dá vida — sem poder destruir a forma.

`ANCHOR_STIFFNESS` (em `ParticleEngine.ts`) é o único botão que decide entre
"nebulosa viva" (≈3.5) e "equação diferencial à solta" (≈0.5).

### 2. Compressão e giro são pose, não força

O punho fechado comprime o campo inteiro por um **uniform de escala radial no
vertex shader**; o giro é um **ângulo acumulado**, também no shader. Nenhum dos
dois é força.

Isso resolve a metáfora exata do instrumento: apertar a mão não puxa partículas
para um ponto, **encolhe o objeto** preservando sua estrutura. E porque ângulo e
escala não injetam energia, não há como eu ganhar ou perder energia com o tempo.

A compressão é aplicada com mola criticamente amortecida (`ForceField.update`),
então o punho fecha como um músculo, com um resto de inércia, em vez de saltar.

### 3. Difusão: o termo que impede o campo de virar fio

Ruído branco por partícula (`DIFFUSION_BASE`) é o único termo que **destrói**
estrutura. Sem ele, qualquer campo vetorial organizado converge para filamentos
em segundos. Com ele, a mesma nuvem preenche volume e lê como gás. Um LCG inteiro
de 4 operações por partícula faz isso sem alocar — `Math.random()` 33 mil vezes
por quadro custaria mais que a física inteira.

### 4. Flow field com média zero

A grade de ruído é gerada a cada ~140 ms e a **média vetorial é subtraída** antes
de ser usada. Sem isso, uma amostra finita de ruído tem direção preferencial e a
nuvem inteira deriva como se houvesse vento constante — o que, com rastro longo,
vira um borrão fora de centro.

### 5. Rastro em vez de bloom

`UnrealBloomPass` exige `EffectComposer`, que limpa o framebuffer a cada quadro —
exatamente o que mata a sensação de nebulosa.

A cada frame: um quad preto com opacidade baixa cobre o quadro anterior, e as
partículas são desenhadas aditivamente por cima. Partículas rápidas desenham
arcos, partículas lentas acumulam em núcleos luminosos. Custo: uma passada de
quad. `renderer.autoClear = false`.

O valor do rastro é **normalizado para 60 fps** (`1 - (1-fade)^(step*60)`), então
a 30 ou 144 Hz a memória visual é a mesma.

### 6. Gesto é métrica contínua, nunca classificação

Não existe `if (isFist)`. Existe `openness: 0..1`.

- **abertura** = média da distância ponta→centro da palma, dividida pela
  distância pulso→base do dedo médio. A divisão é o que torna a métrica
  invariante à distância da câmera e ao tamanho da mão.
- **pinça** = polegar↔indicador na mesma normalização.
- **dispersão** = arco angular das pontas em torno da palma.
- **profundidade** = estimada pelo tamanho aparente da mão.
- **velocidade** = derivada da posição **já filtrada** — derivar o sinal cru
  amplifica o ruído.

A classificação só existe na legenda da tela. Nunca no motor.

### 7. One Euro Filter, não média móvel

Landmarks vibram 1–2px com a mão parada. Média móvel resolve o tremor ao custo
de atrasar justamente o movimento rápido que você quer sentir. O One Euro adapta
a frequência de corte à velocidade do sinal: parado filtra agressivo, em
movimento quase não filtra. É a diferença entre "instrumento" e "sensor barato".

### 8. A mão não colapsa o campo quando sai do quadro

Se `hand.detected` for falso, o atrator permanece na última posição conhecida. Um
campo que morre quando você baixa a mão quebra a metáfora de campo de energia —
ele deve continuar existindo sem você.

### 9. Áudio sempre por rampa

Nenhum `setValueAtTime` em parâmetro audível: tudo `setTargetAtTime` com
constante ≥ 0,25s, mais um `DynamicsCompressor` no fim da cadeia. O drone é
A2/A3/E4 com detune lento — o batimento entre as vozes é o que faz o som parecer
vivo, não um LFO explícito. `setVolume` clampa o master em 0.35.

---

## Ajuste rápido

| Quero | Onde |
| --- | --- |
| campo maior/menor | `ANCHOR_STIFFNESS` e o raio da semente em `ParticleEngine` |
| núcleo mais/menos luminoso | `DIFFUSION_BASE` e `ENERGY_FLOOR` |
| partículas mais grossas | `BASE_POINT_SIZE` em `VisualEngine` |
| giro dos braços | `uSpiral` em `VisualEngine` |
| forma por modo | `src/state/modes.ts` |
| timbre | `src/audio/AudioEngine.ts` |

---

## Privacidade

`getUserMedia` → `<video>` local → MediaPipe em WebAssembly local. Nenhum frame,
landmark ou métrica é transmitido. O botão `câmera` encerra as tracks
(`track.stop()`) imediatamente e a experiência continua pelo ponteiro.

---

## Limites conhecidos

- MediaPipe roda a ~30 Hz no thread principal; a 60 fps o gesto chega com um
  quadro de defasagem. Imperceptível com o filtro, mas é o teto de
  responsividade.
- A física custa ~5 ms por quadro com 11 mil partículas numa GPU integrada
  (Intel UHD 617). O render é barato; o gargalo é o laço da CPU.
- O modelo (`hand_landmarker.task`, ~7 MB) vem do CDN na primeira execução. Use
  `npm run assets` para uso offline.
- Duas mãos são detectadas e misturadas num único centroide; interpretação
  independente por mão ainda não existe.
- O rastro acumula em float 8-bit no framebuffer: exposições muito longas
  mostram banding sutil no azul.
