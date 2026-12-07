# ATMAN

Campo de partículas generativo controlado pela mão e pela respiração. A webcam
vira sensor, o gesto vira força, a força vira imagem e som. Nada sai do
dispositivo.

```bash
npm install
npm run assets   # opcional: baixa o modelo e o runtime wasm para uso offline
npm run dev      # http://localhost:5178
```

`npm run assets` é opcional. Sem ele, o app busca o runtime e o modelo no CDN
do MediaPipe na primeira execução.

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

---

## Arquitetura

```
webcam ─▶ HandTracker ──▶ GestureAnalyzer ──▶ HandSample
             (21 landmarks)   (métricas 0..1)      │
                                                    ▼
                        BreathingEngine ──────▶ ForceField ──▶ ParticleEngine
                                                    │              │
                                                    │              ▼
                                                    └──────▶ VisualEngine (Points + GLSL)
                                                    
                        HandSample ─────────────▶ AudioEngine (Web Audio)
```

Cada módulo ignora a existência dos outros. O único acoplamento é
`src/core/types.ts` — `HandSample`, `FieldParams`, `ModeConfig`. Isso é o que
permite rodar a experiência inteira sem câmera (VirtualHand) ou trocar o
render por outra coisa.

| Módulo | Responsabilidade |
| --- | --- |
| `hands/HandTracker` | câmera, MediaPipe, ciclo de vida das tracks |
| `hands/GestureAnalyzer` | landmarks → métricas contínuas e suavizadas |
| `hands/OneEuroFilter` | filtro temporal que preserva movimento rápido |
| `hands/VirtualHand` | fallback por ponteiro quando não há câmera |
| `sim/ForceField` | dono dos parâmetros; interpola e modula por gesto |
| `sim/FlowField` | grade vetorial 3D de ruído, base do movimento orgânico |
| `sim/ParticleEngine` | integração física, `Float32Array` planos |
| `render/VisualEngine` | Three.js, shaders, persistência de quadro |
| `audio/AudioEngine` | drone generativo em Web Audio puro |
| `state/BreathingEngine` | ciclo respiratório assimétrico |
| `ui/UIController` | eventos e DOM, zero lógica de domínio |
| `core/App` | relógio e fiação |

---

## As decisões que importam

### 1. Simulação na CPU, não GPGPU

A alternativa óbvia seria fazer a física em fragment shaders com ping-pong de
float textures: escala para 500k partículas com custo desprezível. Escolhi o
contrário, e o motivo não é performance — é que os modos precisam ser *o mesmo
motor com parâmetros diferentes*.

Com GPGPU, "massa", "amortecimento" e "vórtice" viram uniformes opacos dentro de
um shader monolítico. Ajustar o comportamento de um modo exige mexer no shader,
não no preset. Na CPU, `ForceField` expõe dez números legíveis e o preset é
literalmente um objeto em `state/modes.ts`.

O preço é o teto de partículas: ~20k a 60fps. O que se compensa de duas formas —
`Float32Array` planos, sem alocação e sem acesso a objeto no laço (todos os
ganhos são copiados para variáveis locais antes de iterar), e densidade visual
vinda de blending aditivo, que faz 20k sprites parecerem 200k.

### 2. Rastro em vez de bloom

`UnrealBloomPass` exige `EffectComposer`, que limpa o framebuffer a cada frame.
Limpar o framebuffer é exatamente o que mata a sensação de nebulosa.

A cada frame: um quad preto com opacidade baixa cobre o quadro anterior, então
as partículas são desenhadas aditivamente por cima. O resultado são trilhas que
desbotam devagar — partículas rápidas desenham arcos, partículas paradas
acumulam em núcleos luminosos. Custo: uma passada de quad. Efeito colateral
melhor que bloom: o campo ganha memória.

`renderer.autoClear = false` e `setTrail()` controlam a opacidade do fade.

### 3. Gesto é métrica contínua, nunca classificação

Não existe `if (isFist)`. Existe `openness: 0..1`.

- **abertura** = média da distância ponta→centro da palma, dividida pela
  distância pulso→base do dedo médio. A divisão é o que torna a métrica
  invariante à distância da câmera e ao tamanho da mão.
- **pinça** = polegar↔indicador na mesma normalização.
- **dispersão** = ângulo entre as pontas em torno do centro.
- **profundidade** = estimada pelo tamanho aparente da mão (mão maior = mais
  perto). Volta a virar `z` no mundo.
- **velocidade** = derivada da posição **já filtrada** — derivar o sinal cru
  produz ruído amplificado.

A classificação acontece só na legenda da tela. Nunca no motor.

### 4. One Euro Filter, não média móvel

Landmarks do MediaPipe vibram 1–2px mesmo com a mão parada. Média móvel resolve
o tremor ao custo de atrasar justamente o movimento rápido que você quer sentir.

O One Euro adapta a frequência de corte à velocidade do sinal: parado, filtra
agressivamente; em movimento, quase não filtra. É a diferença entre "instrumento"
e "sensor barato". Todas as posições e escalares passam por ele.

### 5. Transições por interpolação exponencial, não por animação

`ForceField.update()` aproxima cada parâmetro do alvo com
`lerp(a, b, 1 - exp(-dt/tau))`. Nunca há salto, independentemente de onde o alvo
estiver, e a constante de tempo é independente de framerate — o comportamento é
o mesmo a 30 e a 120fps. É por isso que trocar de modo não "corta".

### 6. A mão não colapsa o campo quando sai do quadro

Se `hand.detected` for falso, o atrator permanece na última posição conhecida e
o sistema continua vivo. Um campo que morre quando você baixa a mão quebra a
metáfora de campo de energia — ele deve continuar existindo sem você.

### 7. Áudio sempre por rampa

Nenhum `setValueAtTime` em parâmetro audível. Tudo `setTargetAtTime` com
constante ≥ 0,25s, mais um `DynamicsCompressor` no fim da cadeia. O drone é
A2/A3/E4 com detune lento: o batimento entre as vozes é o que faz o som parecer
vivo, não um LFO explícito.

---

## Privacidade

`getUserMedia` → `<video>` local → MediaPipe em WebAssembly local. Nenhum frame,
landmark ou métrica é transmitido. O botão `câmera` no painel encerra as tracks
(`track.stop()`) imediatamente, e a experiência continua pelo ponteiro.

---

## Estendendo

**Novo modo:** adicione um objeto em `MODES` (`src/state/modes.ts`). Nada mais.

**Nova força:** um termo no laço de `ParticleEngine.step()` lendo um ganho que o
`ForceField` publica. Mantenha os ganhos em variáveis locais antes do laço.

**Nova métrica de gesto:** calcule em `GestureAnalyzer`, adicione a `HandSample`
em `types.ts`, consuma onde precisar. O TypeScript aponta todos os consumidores.

**Outro som:** `AudioEngine` é a única coisa que conhece Web Audio. Trocar por
AudioWorklet não afeta nada acima dele.

---

## Limites conhecidos

- MediaPipe roda a ~30Hz no thread principal; a 60fps o gesto chega com um
  frame de defasagem. É imperceptível com o filtro, mas é o teto de
  responsividade.
- O modelo (`hand_landmarker.task`, ~7MB) vem do CDN na primeira execução.
  Use `npm run assets` para uso offline.
- Uma mão por padrão. Duas mãos são detectadas e misturadas; a interpretação
  de gestos independentes por mão ainda não existe.
- Câmera frontal espelhada. Webcams externas com orientação estranha podem
  exigir ajuste do sinal de `x` em `GestureAnalyzer`.
