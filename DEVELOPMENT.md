# DEVELOPMENT.md — Progresso de desenvolvimento do PULSAR

## 1. Visão geral

PULSAR foi construído do zero como um jogo **original** de arena FPS de
*marcação luminosa*, em **Three.js + Vite**, com arquitetura modular. A gravação
de referência (RIVALS) orientou **apresentação e experiência**; toda a
implementação, arte, geometria, texturas, áudio, nomes e identidade são próprios.

**Direção de arte (revisão visual):** o visual passou por uma repaginação para
ficar mais vibrante e legível — pipeline de *bloom* neon dedicado
(`EffectComposer` + `UnrealBloomPass` + tonemap ACES Filmic), iluminação das
arenas reequilibrada (sem branco estourado), domo de céu em degradê no hub e nas
arenas, avatar blocky estilizado redesenhado, e interface com tipografia própria
(Baloo 2 + Rajdhani), botões/painéis com acabamento e brilho de marca.

## 2. Orientado pela gravação × projetado de forma independente

| Orientado pela gravação (apresentação/UX) | Projetado de forma independente |
|---|---|
| Barra de navegação inferior e botão de jogar em destaque | Nome, logo e paleta (ciano/magenta/limão) |
| Padrão de abas nas configurações | Conceito de esporte de **luz** (sem armas reais) |
| Riqueza de ajustes de crosshair/hitmarker/acessibilidade | Equipamentos fictícios (Pulso, Rajada, Facho, Orbe, Lança, Escudo) |
| Inventário com prévia 3D + grade com raridade/cadeado | Geometria própria das 3 arenas |
| Tela de seleção de modos (cards) | Hub caminhável com estações de interação |
| Estilo de arena claro, legível e quadriculado | Regras de pontuação por **marcação**, bots como alvos |
| HUD de partida (timer, placar, crosshair) | Todo o código, texturas procedurais e áudio sintetizado |

Detalhes da análise em `REFERENCE.md`.

## 3. Arquitetura (resumo)

- **core/** — `Game` (orquestrador + máquina de estados + laço com limite de
  FPS), `Settings`, `Profile` (ambos com versão de esquema, migração e
  validação), `Input` (teclado/mouse/gamepad), `Audio` (WebAudio sintetizado),
  `Perf` (presets de qualidade + medidor de FPS), `events` (barramento).
- **render/** — `Renderer` (qualidade/escala), `materials` (texturas procedurais
  + materiais compartilhados/cacheados), `Preview` (prévia 3D independente).
- **world/** — `Lobby` (hub), `arenas/{nucleo,patio,lab}`, `ArenaLoader` (ambiente
  + disposal), `build` (helpers + colisores).
- **entities/** — `Player` (movimentação + câmera + disparo), `PlayerModel`
  (avatar animado), `Device` (modelos + pool de projéteis), `Bot`, `Target`.
- **game/** — `Combat` (resolução de acertos + efeitos), `MatchManager`
  (fases/rodadas/pontuação), `training`, `achievements`.
- **ui/** — `UI` (telas + foco teclado/controle), `components`, `hud`, `screens/*`.
- **data/** — dispositivos, cosméticos, personagens, arenas, modos, paleta.

## 4. Funcionalidades implementadas

| Área | Situação |
|---|---|
| Tela inicial + navegação + versão | ✅ |
| Lobby 3D caminhável com estações (Jogar/Mochila/Treino/Perfil) | ✅ |
| Cenário 3D animado de fundo nos menus (com opção de desligar) | ✅ |
| Câmera 1a pessoa: FOV, sensibilidade X/Y, inversão, oscilação, ADS, tremor | ✅ |
| Movimentação: caminhar, correr, pular, **deslize esportivo**, colisão AABB | ✅ |
| Diagonal sem ganho de velocidade; retorno ao sair do mapa | ✅ |
| Equipamentos: único, rajada, contínuo, orbe (arco), carga (precisão), escudo | ✅ |
| Projéteis de luz (pool) + hitscan + marcação em área | ✅ |
| Pontuação por marcação, rodadas, contagem regressiva, resumo e resultado | ✅ |
| 4 modos (Tempo, Duelo, Equipes, Prática) + 3 arenas + seleção de opções | ✅ |
| Participantes virtuais (bots) rotulados, com dificuldade e navegação básica | ✅ |
| Treino separado com 7 exercícios + recordes + reinício rápido + prática livre | ✅ |
| Inventário: personagem/cores/acessórios, loadout, skins, rastros, escudos | ✅ |
| Prévia 3D giratória; favoritar; cadeado/desbloqueio por desafios | ✅ |
| HUD de partida: crosshair configurável, hitmarker, placar, equipamentos | ✅ |
| Configurações: Gráficos, Áudio, Câmera, Mira, Controles, Acessibilidade | ✅ |
| Remapeamento de teclas com detecção de conflito; restaurar padrões | ✅ |
| Áudio sintetizado (menu, passos, disparos, rodada, pontuação, música, ambiente) | ✅ |
| Perfil local: nome, estatísticas, recordes, conquistas, backup, redefinir | ✅ |
| Persistência local com versão de esquema, migração e validação defensiva | ✅ |
| Acessibilidade: alto contraste, reduzir movimento/flashes, escala de UI | ✅ |
| Desempenho: presets, escala de resolução, limite de FPS, contador de FPS | ✅ |
| Navegação por teclado e controle com foco visível | ✅ |
| Captura/liberação de cursor com aviso de clique; pausa; perda de foco | ✅ |

## 5. Funcionalidades parciais / pendentes (honesto)

| Item | Situação | Observação |
|---|---|---|
| Multiplayer online | ❌ (fora do escopo) | Tudo é local; nunca é anunciado online. |
| IA avançada dos bots | ⚠️ parcial | Navegação simples (ir ao alvo + desvio por raycast + strafe); sem pathfinding em malha. Priorizamos estabilidade. |
| Suporte a DualSense "testado" | ⚠️ não testado com hardware | A Gamepad API está implementada (eixos/botões/zona morta), mas **não houve** teste com um DualSense real neste ambiente. A vibração é acionada por configuração, porém não validada. |
| Tela cheia | ✅ com ressalva | Depende de permissão do navegador. |
| Rampas verdadeiras (declives) | ⚠️ | As "rampas" usam degraus/plataformas (colisão AABB), não planos inclinados. |
| Rastro cosmético no mundo | ⚠️ | O rastro é selecionável e aparece na prévia; o efeito no mundo durante corrida/deslize é mínimo. |
| Efeitos de pós-processamento | ✅ | Pipeline de *bloom* dedicado (`EffectComposer` + `UnrealBloomPass` + `OutputPass`), com *toggle* por perfil e limiar ajustado para só o neon brilhar. |
| Contorno neon automático + emblema de piso + luzes de acento nas arenas | ✅ | Arestas brilhantes em toda a geometria estrutural; anéis de luz no centro; luzes coloridas do tema. |
| Tipografia própria embarcada (Baloo 2 + Rajdhani) | ✅ | Via `@fontsource` (sem CDN em runtime). |
| Migração entre versões de save | ✅ base | Estrutura de migração por versão de esquema pronta; sem migrações complexas ainda (v1→atual via mesclagem defensiva). |

## 6. Testes realmente executados

Ambiente: Node 22, Chromium headless com SwiftShader (WebGL por software),
viewport 1280×720. Script em `scripts/` do pacote de testes (Playwright).

| Teste | Resultado |
|---|---|
| `npm run build` (Vite) | ✅ 68 módulos transformados, sem erros |
| `npm run check` (sintaxe de 46 arquivos) | ✅ 0 erros |
| Carregar a aplicação / console do navegador | ✅ **nenhum erro** de console/página |
| Navegar Tela inicial → Ajustes (abas) → Mochila → Treino → Perfil → Modos | ✅ |
| Iniciar partida (Duelo): contagem, HUD, bot, placar | ✅ |
| Construir as 3 arenas (Núcleo/Pátio/Lab) + modo Equipes (5 bots) | ✅ colisores e cena gerados; sem erros |
| Fluxo de resultados (equipes) + voltar ao lobby | ✅ |
| Entrar no hub caminhável (1a pessoa) | ✅ |
| Prática livre + alvos | ✅ |
| Treino: iniciar exercício e finalizar → tela de resultados/recorde | ✅ |

### Não foi possível testar neste ambiente (registrado)

- **FPS real / 60 FPS medido:** o navegador headless usa WebGL por software
  (SwiftShader) e **limita o `requestAnimationFrame`**, então medições de FPS
  aqui **não representam** hardware real. Nenhum número de desempenho foi
  inventado.
- **DualSense/controle físico:** sem hardware disponível.
- **Tela cheia real:** o modo headless não concede o gesto de tela cheia.

Recomenda-se uma passada final em um navegador real no notebook alvo para
confirmar sensação de controle e FPS nos perfis Baixo/Médio.

## 7. Decisões de desempenho

- Texturas **procedurais** (canvas) e materiais **compartilhados/cacheados**.
- Geometrias de caixa cacheadas; arquibancadas por **InstancedMesh**.
- Projéteis e efeitos de marcação em **pool** (sem alocação por quadro).
- Bots distantes atualizam com **menor frequência** (LOD simples).
- Sombras/partículas/pós e escala de resolução controlados por preset e por
  ajuste individual; **limite de FPS** (30/60/livre).
- `dispose()` libera geometrias/texturas exclusivas ao trocar de arena.

## 8. Ideias futuras

Planos inclinados reais, pathfinding em navmesh, mais cosméticos e conquistas,
replays, decalques de logo no piso, e um editor de crosshair com presets salvos.
