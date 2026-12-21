// characters.js — avatares estilizados originais (proporcoes arcade).
// Cada personagem define cor base, variacoes de cor selecionaveis e um tipo de
// silhueta para o construtor de modelo (PlayerModel).
export const CHARACTERS = [
  {
    id: 'char_nova',
    nome: 'Nova',
    silhueta: 'atleta',
    descricao: 'Corredora ágil do circuito de luz.',
    rarity: 'comum',
    cores: [0x22d3ee, 0xa855f7, 0xa3e635, 0xfb7185, 0xfbbf24, 0xf3f7ff],
  },
  {
    id: 'char_volt',
    nome: 'Volt',
    silhueta: 'robusto',
    descricao: 'Defensor de linha, estável sob pressão.',
    rarity: 'raro',
    cores: [0xe24bbf, 0x38bdf8, 0x84cc16, 0xf97316, 0x94a3b8],
  },
  {
    id: 'char_iris',
    nome: 'Íris',
    silhueta: 'esguio',
    descricao: 'Marcadora de precisão à longa distância.',
    rarity: 'epico',
    cores: [0x34f5c5, 0xc084fc, 0xfde047, 0xf3f7ff],
  },
  {
    id: 'char_pix',
    nome: 'Pix',
    silhueta: 'compacto',
    descricao: 'Pequeno, rápido e difícil de marcar.',
    rarity: 'raro',
    cores: [0xa3e635, 0x22d3ee, 0xfb7185, 0xfbbf24],
  },
];

export const CHAR_BY_ID = Object.fromEntries(CHARACTERS.map(c => [c.id, c]));

// Nomes ficticios para participantes virtuais (bots). Claramente nao-reais.
export const BOT_NAMES = [
  'Eco', 'Fóton', 'Quasar', 'Lúmen', 'Vértex', 'Prisma', 'Cátodo', 'Néon',
  'Zênite', 'Fluxo', 'Arco', 'Cintila', 'Órbita', 'Plasma', 'Fagulha', 'Vetor',
];
