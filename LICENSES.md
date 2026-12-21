# Licenças — PULSAR

Este documento lista a procedência e a licença de todo o código e de todos os
recursos usados no jogo **PULSAR**. O objetivo é deixar claro o que é original
deste projeto e o que vem de terceiros (sempre sob licença permissiva).

> Resumo: todo o conteúdo do jogo (código do jogo, arte, modelos, texturas,
> sons e música) é **original e criado para este projeto**. As únicas
> dependências de terceiros são bibliotecas de software e arquivos de fonte,
> todas sob licenças permissivas (MIT e SIL Open Font License), listadas abaixo.

---

## 1. Conteúdo original do projeto (PULSAR)

Criado integralmente para este projeto. Direitos reservados ao autor do projeto.

| Categoria | Itens | Como foi gerado |
|-----------|-------|-----------------|
| Código do jogo | Todo o diretório `src/` | Código-fonte próprio (JavaScript / ES Modules) |
| Modelos 3D | Avatar, equipamentos, arenas, alvos, cenário do lobby | Gerados por código com geometrias do Three.js (sem arquivos de modelo importados) |
| Texturas | Grades, hexágonos, pisos, domo de céu | Desenhadas por código em `<canvas>` e shaders (procedurais, sem imagens externas) |
| Áudio (efeitos e música) | Todos os sons e trilha | Sintetizados em tempo real via Web Audio API (sem arquivos de áudio externos) |
| Identidade visual | Nome "PULSAR", paleta de cores, HUD, menus, ícones | Design próprio |
| Textos | README, DEVELOPMENT, REFERENCE, textos da interface | Redação própria |
| Capturas de tela | `docs/screenshots/*` | Geradas a partir da execução do próprio jogo |

**Nenhum** recurso (arte, modelo, skin, som, nome, marca ou código) foi
copiado de RIVALS, da Roblox, ou de qualquer outro jogo. O vídeo de referência
foi usado apenas para estudo da **experiência e apresentação**, conforme
documentado em `REFERENCE.md`.

Licença sugerida para o conteúdo original: a critério do autor (ex.: MIT, ou
"todos os direitos reservados"). Defina aqui a licença desejada antes de
distribuir publicamente.

---

## 2. Dependências de software (terceiros)

### three — 0.160.1
- Biblioteca de renderização WebGL/3D.
- Licença: **MIT**.
- Site: https://threejs.org
- Repositório: https://github.com/mrdoob/three.js
- Inclui os add-ons usados do pacote (`EffectComposer`, `RenderPass`,
  `UnrealBloomPass`, `OutputPass`), distribuídos sob a mesma licença MIT.

### vite — 5.4.11 (dependência de desenvolvimento)
- Empacotador/servidor de desenvolvimento. Não é embarcado no jogo final.
- Licença: **MIT**.
- Site: https://vitejs.dev
- Repositório: https://github.com/vitejs/vite

---

## 3. Fontes

As fontes são distribuídas pelos pacotes `@fontsource`, que empacotam os
arquivos de fonte localmente (não há carregamento de CDN externa em tempo de
execução).

### @fontsource/baloo-2 — ^5.3.1
- Empacotamento (código do pacote): **MIT**.
- Arquivos de fonte **Baloo 2**: **SIL Open Font License 1.1 (OFL)**.
- Autoria da fonte: Ek Type.
- Projeto: https://github.com/fontsource/font-files

### @fontsource/rajdhani — ^5.3.1
- Empacotamento (código do pacote): **MIT**.
- Arquivos de fonte **Rajdhani**: **SIL Open Font License 1.1 (OFL)**.
- Autoria da fonte: Indian Type Foundry.
- Projeto: https://github.com/fontsource/font-files

> A SIL OFL permite uso, estudo, modificação e redistribuição das fontes,
> inclusive embarcadas em produtos, desde que preservados os avisos de licença
> e que os arquivos de fonte não sejam vendidos isoladamente. Consulte o texto
> completo em https://openfontlicense.org.

---

## 4. Texto das licenças

### MIT (resumo)

> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software... THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY
> OF ANY KIND.

O texto integral de cada licença MIT acompanha cada dependência em
`node_modules/<pacote>/LICENSE` após a instalação (`npm install`).

### SIL Open Font License 1.1

Texto integral disponível em https://openfontlicense.org e incluído junto aos
pacotes `@fontsource/*` correspondentes em `node_modules`.

---

## 5. Observação sobre o material de referência

O arquivo de vídeo `Video Project 1.mp4` (gravação do jogo RIVALS, da Roblox)
foi fornecido **apenas como referência de experiência** e **não** faz parte do
produto distribuído. Nenhum trecho, imagem, áudio, modelo, textura, nome ou
marca desse material foi incorporado ao jogo. RIVALS, Roblox e marcas
relacionadas pertencem aos seus respectivos detentores e não têm qualquer
vínculo com este projeto.
