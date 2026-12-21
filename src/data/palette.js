// Paleta central do PULSAR (lado JS). Mantida em sincronia com styles.css.
export const COLORS = {
  bg0: 0x080b16,
  bg1: 0x0b1020,
  bg2: 0x121a30,
  cyan: 0x22d3ee,
  magenta: 0xc94bdd,
  violet: 0xa855f7,
  lime: 0xa3e635,
  amber: 0xfbbf24,
  red: 0xfb5a6a,
  white: 0xf3f7ff,
  teamA: 0x22d3ee,
  teamB: 0xe24bbf,
};

// Cores de raridade de cosmeticos.
export const RARITY = {
  comum:    { key: 'comum',    nome: 'Comum',    cor: 0x8aa0c8, css: '#8aa0c8' },
  raro:     { key: 'raro',     nome: 'Raro',     cor: 0x38bdf8, css: '#38bdf8' },
  epico:    { key: 'epico',    nome: 'Épico',    cor: 0xa855f7, css: '#a855f7' },
  lendario: { key: 'lendario', nome: 'Lendário', cor: 0xfbbf24, css: '#fbbf24' },
  pulsar:   { key: 'pulsar',   nome: 'Pulsar',   cor: 0x34f5c5, css: '#34f5c5' },
};

export function hexCss(n) { return '#' + n.toString(16).padStart(6, '0'); }
