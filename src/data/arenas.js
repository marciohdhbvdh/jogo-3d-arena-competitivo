// arenas.js — metadados das arenas originais. A geometria e construida pelos
// modulos em world/arenas/<builder>.js. Nenhuma geometria copia os mapas da
// referencia; o estilo (claro, legivel, quadriculado) foi reinterpretado.
export const ARENAS = [
  {
    id: 'arena_nucleo',
    nome: 'Núcleo Técnico',
    builder: 'nucleo',
    estilo: 'Compacta e vertical',
    descricao: 'Arena técnica compacta com plataformas e rampas curtas. Combates rápidos.',
    tema: { chao: 0xbccadf, grade: 0x8296c4, estrutura: 0xa6b4d6, acento: 0x22d3ee },
    tamanho: 46,
  },
  {
    id: 'arena_patio',
    nome: 'Pátio Solar',
    builder: 'patio',
    estilo: 'Aberta e ampla',
    descricao: 'Pátio esportivo futurista ao ar livre, com cobertura e arquibancadas.',
    tema: { chao: 0xd2cdb4, grade: 0xaa9c72, estrutura: 0xb3bd92, acento: 0xa3e635 },
    tamanho: 60,
  },
  {
    id: 'arena_lab',
    nome: 'Laboratório Holográfico',
    builder: 'lab',
    estilo: 'Média, modular',
    descricao: 'Laboratório de desafios com paredes holográficas e cantos chanfrados.',
    tema: { chao: 0xc8bfe2, grade: 0x9888c4, estrutura: 0xaea2d6, acento: 0xa855f7 },
    tamanho: 52,
  },
];

export const ARENA_BY_ID = Object.fromEntries(ARENAS.map(a => [a.id, a]));
