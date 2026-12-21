# PULSAR — Arena de Luz

**PULSAR** é um jogo 3D competitivo de arena em **primeira pessoa**, de *esporte
de marcação luminosa*. Você usa **emissores de luz fictícios** para **marcar**
alvos e oponentes e somar pontos — sem armas reais, sem ferimentos, sem Roblox.
Roda localmente no navegador (WebGL/Three.js).

> Projeto **original**. A gravação de referência (RIVALS) foi usada apenas para
> orientar apresentação e experiência — nenhum arquivo, arte, modelo, skin, nome
> ou marca do jogo de referência foi copiado. Veja `REFERENCE.md`.

![Tela inicial](docs/screenshots/01-tela-inicial.png)

---

## Como executar

Pré-requisito: **Node.js 18+** (testado no Node 22).

### Modo de desenvolvimento (recomendado para testar)

```bash
npm install
npm run dev
```

Depois abra o endereço mostrado no terminal (por padrão
**http://127.0.0.1:5173/**) em um navegador atualizado (Chrome, Edge ou Firefox).

### Build de produção + visualização local

```bash
npm install
npm run build
npm run preview
```

Abra **http://127.0.0.1:4173/**. O build fica na pasta `dist/` e é totalmente
estático (não depende de nenhum serviço externo para rodar).

### Verificação de sintaxe

```bash
npm run check
```

> **Áudio:** por política dos navegadores, o som só é ativado após o primeiro
> clique ou tecla. **Mouse:** ao entrar em uma partida/treino/lobby, o navegador
> pode exigir um clique na tela para **capturar o cursor** — um aviso aparece
> quando isso acontece. Pressione **Esc** para liberar o cursor / pausar.

---

## Controles

### Teclado e mouse (padrão, reconfigurável em Ajustes ▸ Controles)

| Ação | Tecla |
|---|---|
| Mover | **W A S D** |
| Correr | **Shift** |
| Pular | **Espaço** |
| Deslizar | **Ctrl** |
| Disparar / marcar | **Mouse Esquerdo** |
| Mira aproximada (ADS) | **Mouse Direito** |
| Habilidade / interagir no lobby | **E** |
| Recarregar | **R** |
| Trocar equipamento | **Q** ou **roda do mouse** |
| Equipamento 1 / 2 / 3 | **1 / 2 / 3** |
| Pausar / voltar | **Esc** |
| Reiniciar exercício (treino) | **R** |

### Controle (Gamepad API)

Analógico esquerdo move, analógico direito olha; **A** pula, **B** desliza,
**X** habilidade, **Y** recarrega, **RB** dispara, **LB** troca, **Start** pausa.
Zona morta e sensibilidade ajustáveis em Ajustes. Também é possível navegar os
menus pelo d-pad/analógico. *(Veja a nota sobre o DualSense em `DEVELOPMENT.md`.)*

---

## Modos de jogo (locais)

| Modo | Descrição |
|---|---|
| **Desafio de Tempo** | Solo contra o relógio: marque o máximo de alvos holográficos. |
| **Duelo Esportivo** | Partida por pontos contra 1 participante virtual, em rodadas. |
| **Equipes** | Ciano × Magenta: as marcações de todos somam ao placar da equipe. |
| **Prática Livre** | Sem tempo e sem pressão; teste equipamentos e movimentação. |

Além disso há o **Treino** (separado das partidas) com 7 exercícios: alvos
estáticos, alvos móveis, desafio de tempo, sequência de cores, controle de
movimentação, percurso de saltos e percurso de deslize.

**Arenas originais:** Núcleo Técnico (compacta/vertical), Pátio Solar
(aberta/externa) e Laboratório Holográfico (modular).

**Equipamentos (emissores de luz fictícios):** Emissor de Pulso, Rajada de Luz,
Facho Contínuo, Orbe Luminoso, Lança de Alcance e Escudo de Energia. Os
cosméticos **não** dão vantagem competitiva.

---

## Requisitos de hardware (estimados)

Alvo de desenvolvimento: **notebook com ~4 GB de RAM e gráficos integrados**.

- Comece no perfil **Baixo** e resolução **720p** (Ajustes ▸ Gráficos).
- É possível **limitar a 30 FPS**, desligar sombras/partículas/pós-processamento
  e reduzir a escala de resolução.
- Um contador de FPS opcional ajuda a ajustar.

> As taxas de quadros variam conforme o hardware/navegador. **Não prometemos**
> um FPS fixo — ajuste o perfil gráfico ao seu equipamento. Resultados medidos
> em ambiente de teste estão em `DEVELOPMENT.md`.

---

## Recursos externos e licenças

- **Three.js** (`three`, 0.160.1) — renderização WebGL. Licença **MIT**.
- **Vite** (dev/build) — licença **MIT**.
- **Todo o resto é original**: código, geometria das arenas, modelos,
  **texturas procedurais** (geradas por canvas, sem imagens externas),
  **efeitos sonoros e música** (sintetizados via WebAudio, sem arquivos de
  áudio externos), ícones e identidade visual.
- **Sem fontes externas** (usa fontes do sistema), sem CDNs, sem rastreadores,
  sem compras, sem contas e sem coleta de dados. Veja `LICENSES.md`.

---

## Privacidade e dados

O progresso é salvo **apenas localmente** (localStorage do navegador): nome do
jogador, preferências, cosméticos desbloqueados, equipamento, recordes,
estatísticas e conquistas. Nada é enviado a servidores. É possível **exportar um
backup** e **redefinir o progresso** em Perfil.

---

## Documentos do projeto

- `REFERENCE.md` — análise da gravação de referência (o que foi observado × o que
  foi projetado de forma independente).
- `DEVELOPMENT.md` — progresso, decisões, tabelas de funcionalidades
  (implementadas × pendentes) e resultados de testes realmente executados.
- `LICENSES.md` — licenças dos recursos utilizados.

## Estrutura

```
pulsar/
  index.html            # entrada
  src/
    core/               # loop, estados, settings, profile, input, áudio, perf
    render/             # renderizador, materiais/texturas, prévia 3D
    world/              # lobby + arenas + carregador
    entities/           # jogador, avatar, dispositivos, bots, alvos
    game/               # combate, partidas, treino, conquistas
    ui/                 # componentes, telas, HUD
    data/               # dispositivos, cosméticos, personagens, arenas, modos
  docs/screenshots/     # capturas próprias
```
