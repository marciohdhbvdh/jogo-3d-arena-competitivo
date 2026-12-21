// devices.js — equipamentos ficticios de ESPORTE LUMINOSO.
// Nada de armas reais: sao emissores de luz que "marcam" alvos. As regras de
// pontuacao sao transparentes (tagValue) e os cosmeticos nao alteram parametros.
//
// Campos de parametro (ajustaveis para balanceamento):
//   fireMode : single | burst | auto | charge | lob | utility
//   fireRate : disparos por segundo (para single/auto)
//   burst    : disparos por rajada (burst)
//   speed    : velocidade do projetil (u/s)  (0 = hitscan instantaneo)
//   gravity  : queda do projetil (u/s^2)      (orbe)
//   spread   : dispersao em radianos
//   range    : alcance maximo da marcacao (u)
//   mag      : capacidade de carga
//   reload   : tempo de recarga (s)
//   tagValue : pontos por marcacao
//   cooldown : recarga de habilidade (utility), em s

export const DEVICES = [
  {
    id: 'dev_pulso',
    nome: 'Emissor de Pulso',
    categoria: 'emissor',
    rarity: 'comum',
    cor: 0x22d3ee,
    descricao: 'Disparo único de luz. Confiável e preciso a média distância.',
    fireMode: 'single',
    fireRate: 4.5, speed: 90, gravity: 0, spread: 0.006, range: 70,
    mag: 12, reload: 1.1, tagValue: 1, model: 'pistol',
  },
  {
    id: 'dev_rajada',
    nome: 'Rajada de Luz',
    categoria: 'emissor',
    rarity: 'raro',
    cor: 0x38bdf8,
    descricao: 'Rajada de três pulsos. Ótima para média distância.',
    fireMode: 'burst',
    fireRate: 3, burst: 3, burstDelay: 0.06, speed: 95, gravity: 0, spread: 0.014, range: 60,
    mag: 18, reload: 1.4, tagValue: 1, model: 'rifle',
  },
  {
    id: 'dev_facho',
    nome: 'Facho Contínuo',
    categoria: 'emissor',
    rarity: 'raro',
    cor: 0x34f5c5,
    descricao: 'Feixe automático rápido de curto alcance. Muitos pulsos leves.',
    fireMode: 'auto',
    fireRate: 11, speed: 80, gravity: 0, spread: 0.03, range: 38,
    mag: 30, reload: 1.6, tagValue: 1, model: 'smg',
  },
  {
    id: 'dev_orbe',
    nome: 'Orbe Luminoso',
    categoria: 'orbe',
    rarity: 'epico',
    cor: 0xa855f7,
    descricao: 'Lança uma esfera de luz em arco que reluz na área ao tocar.',
    fireMode: 'lob',
    fireRate: 1.1, speed: 34, gravity: 24, spread: 0.01, range: 120,
    splash: 4.5, mag: 4, reload: 1.8, tagValue: 2, model: 'launcher',
  },
  {
    id: 'dev_lanca',
    nome: 'Lança de Alcance',
    categoria: 'alcance',
    rarity: 'epico',
    cor: 0xfbbf24,
    descricao: 'Marcador de precisão para alvos geométricos distantes. Carrega antes de emitir.',
    fireMode: 'charge',
    fireRate: 0.9, chargeTime: 0.35, speed: 0, gravity: 0, spread: 0.0, range: 220,
    mag: 5, reload: 1.9, tagValue: 3, model: 'lance',
  },
  {
    id: 'dev_escudo',
    nome: 'Escudo de Energia',
    categoria: 'utilidade',
    rarity: 'lendario',
    cor: 0x84cc16,
    descricao: 'Barreira cosmética de energia que bloqueia marcações por um instante.',
    fireMode: 'utility',
    cooldown: 10, duration: 2.2, tagValue: 0, model: 'shield',
  },
];

export const DEVICE_BY_ID = Object.fromEntries(DEVICES.map(d => [d.id, d]));

export const CATEGORIES = {
  emissor:   { nome: 'Emissores',  cor: 0x22d3ee },
  orbe:      { nome: 'Orbes',      cor: 0xa855f7 },
  alcance:   { nome: 'Alcance',    cor: 0xfbbf24 },
  utilidade: { nome: 'Utilidades', cor: 0x84cc16 },
};
