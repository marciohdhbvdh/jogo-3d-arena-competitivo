# REFERENCE.md — Análise da gravação de referência

> Este documento registra **o que foi observado** na gravação fornecida pelo
> usuário e **separa** as observações confirmadas das decisões de implementação
> do PULSAR. A gravação foi usada apenas para orientar apresentação e
> experiência — **nenhum arquivo, arte, modelo ou marca do jogo de referência
> foi copiado**.

## 1. Integridade do arquivo

- Arquivo: `Video Project 1.mp4`
- Tamanho: 291.772.955 bytes (~278 MB)
- Container: `mov,mp4,m4a` | Vídeo: **H.264 1280×720 @ 30 fps** | Áudio: AAC
- Duração: **526,667 s (~8 min 47 s)**
- Leitura: **OK** (ffprobe sem erros). Foram extraídos 75 quadros (1 a cada 7 s)
  mais dois quadros em resolução cheia (lobby ~343 s; partida ~362 s) para análise.

O jogo de referência observado é **RIVALS** (um FPS arcade do Roblox), com a
interface em português do Brasil e um tema sazonal de inverno/Natal. O terço
final da gravação mostra o **desktop do usuário e um vídeo do YouTube** (reação
de um criador), que **não faz parte da interface do jogo** e foi ignorado para
fins de design.

## 2. Telas observadas e momentos aproximados

| Trecho (aprox.) | Conteúdo observado |
|---|---|
| 0:00–0:20 | Lobby/hub + tela de seleção de modos ("Jogo de Armas", "Mata-mata em Time", "Todos Contra Todos") |
| 0:20–1:40 | Menus de **Configurações**: interface, mira (crosshair), marcador de acerto (hitmarker), acessibilidade, assistência de mira, câmera |
| 1:40–2:20 | **Keybindings** (mapeamento de teclas): atacar, habilidade, recarregar, inspecionar, mover, pular, correr, agachar, deslizar |
| 2:20–5:30 | **Inventário de skins** (armas e corpo-a-corpo) com prévia 3D sobre um sofá natalino, hotbar com cores de raridade, botão "Voltar", "Favoritado" |
| 5:30–5:50 | Lobby neon principal (hub com "VS", botão "Tocar") |
| 5:50–6:10 | Gameplay em **primeira pessoa** em arena clara com piso quadriculado; crosshair; kill feed; painel "Tarefas Diárias" |
| 6:10–8:47 | Desktop do usuário / vídeo do YouTube (fora do escopo) |

## 3. Observações confirmadas (o que dá para ver)

### Lobby / hub (confirmado)
- Fundo escuro (azul-marinho) com **letreiros em neon** azul.
- **Barra de navegação inferior** com ícones + rótulos: Mochila, Armas, Tarefas,
  Loja, Passe, Recuperar, Evento (com selos de notificação numéricos).
- **Botão central grande** verde-limão "Tocar".
- Topo-centro: **moeda/contador** (ex.: 487) com ícone de gema.
- Topo-direito: região/ping ("Brasil 23fps 33ms"), amigos, sino de notificações.
- Painel à esquerda **"Tarefas Diárias"** com metas e multiplicadores de recompensa.
- Card à direita de **matchmaking "VS"** com botão "Juntar-se".
- **Avatar 3D** do jogador parado no hub, com prompt de interação ("Q") e troféu.

### Menus / configurações (confirmado)
- Abas no topo (ícones) alternando categorias.
- Toggles (liga/desliga) verdes, dropdowns, sliders com valor numérico.
- Crosshair totalmente configurável: **escala, rotação, transparência, barras,
  marcador de acerto** (ativado/escala/rotação/transparência/transparência crítica).
- Acessibilidade: **esquema de controles, zona morta do joystick, câmera de 3ª
  pessoa, tempo de reação, assistência de mira**.
- Keybindings completos e reconfiguráveis (teclado e botões de controle lado a lado).
- Botão **"Redefinir"** para restaurar padrões.

### Inventário (confirmado)
- **Prévia 3D central** grande do item, girando/posicionada em cena decorada.
- **Hotbar/grade** de variantes com **cores de raridade** e cadeados (bloqueados).
- Categorias (armas de longo alcance, corpo-a-corpo, utilidades).
- "Favoritado" (toggle) e "Voltar".
- Nome + descrição do item (ex.: "Obtido em uma Maleta de Visual").

### Modos (confirmado)
- Tela "Experimente esses modos…" com cards: **Jogo de Armas, Mata-mata em
  Time, Todos Contra Todos**.

### Gameplay (confirmado)
- **Primeira pessoa**; arena **clara, minimalista, com piso/paredes
  quadriculados** (grade cinza sobre branco), alta legibilidade.
- Crosshair pequeno central (ponto); mira (ADS) com viewport ampliada.
- Kill feed / painel de tarefas sobreposto; inimigos destacados por cor.
- Personagens em estilo **blocado/estilizado** (bonecos do Roblox).

## 4. O que NÃO foi reproduzido (decisões originais do PULSAR)

Para cumprir o escopo (jogo **original**, sem armas reais, sem Roblox,
esporte de **marcação luminosa**), as seguintes escolhas foram feitas de forma
independente:

- **Identidade própria:** nome **PULSAR**, paleta ciano/magenta/limão sobre
  azul-escuro, tipografia e ícones próprios. Nenhum logo/skin/nome do RIVALS.
- **Sem armas reais:** os "equipamentos" são **emissores de luz fictícios**
  (Pulso, Rajada, Facho, Orbe, Lança de alcance, Escudo). Nada de sangue,
  ferimentos ou réplicas de armas.
- **Pontuação por marcação:** acertos marcam o alvo com luz (**marcações**),
  sem morte realista — alvos/jogadores levam um "atordoamento" luminoso e voltam.
- **Geometria original das arenas:** três arenas próprias (Núcleo Técnico, Pátio
  Solar, Laboratório Holográfico) — inspiradas no *estilo* claro e quadriculado,
  **sem** reproduzir a geometria dos mapas da referência.
- **Hub próprio:** lobby caminhável com estações de interação (Jogar, Mochila,
  Treino, Perfil), em vez da cópia do hub observado.
- **Sem lojas/compras/dinheiro real, sem multiplayer online, sem simular
  jogadores reais** — bots são claramente identificados como virtuais.

## 5. Como a análise foi usada

A gravação orientou: hierarquia de telas, presença de uma barra de navegação
inferior, botão de jogar em destaque, padrão de abas nas configurações, a
riqueza de ajustes de crosshair/acessibilidade, o formato de inventário com
prévia 3D + grade de raridade, e o estilo visual claro e legível das arenas.
Tudo foi **reinterpretado** em arte, código e nomes próprios.
