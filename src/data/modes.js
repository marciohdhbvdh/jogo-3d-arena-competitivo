// modes.js — modos de jogo locais. Nenhum modo online; bots sao claramente
// identificados como virtuais.
export const MODES = [
  {
    id: 'modo_tempo',
    nome: 'Desafio de Tempo',
    icon: '⏱',
    objetivo: 'Faça o máximo de marcações antes do tempo acabar.',
    team: false,
    solo: true,
    bots: 0,
    opts: { arena: true, duration: true, rounds: false, difficulty: true },
    duracaoPadrao: 90,
    regras: 'Você contra o relógio. Alvos holográficos aparecem pela arena; cada marcação vale pontos. Sem oponentes.',
  },
  {
    id: 'modo_duelo',
    nome: 'Duelo Esportivo',
    icon: '⚔',
    objetivo: 'Marque mais que o adversário em cada rodada.',
    team: false,
    solo: false,
    bots: 1,
    opts: { arena: true, duration: true, rounds: true, difficulty: true },
    duracaoPadrao: 70,
    roundsPadrao: 3,
    regras: 'Partida por pontos contra um participante virtual. Vence quem tiver mais marcações ao fim das rodadas.',
  },
  {
    id: 'modo_equipes',
    nome: 'Equipes',
    icon: '🛡',
    objetivo: 'Some pontos com sua equipe contra a equipe adversária.',
    team: true,
    solo: false,
    bots: 5, // total de outros participantes (divididos entre times)
    opts: { arena: true, duration: true, rounds: true, difficulty: true },
    duracaoPadrao: 90,
    roundsPadrao: 2,
    regras: 'Ciano contra Magenta. As marcações de todos os integrantes somam para o placar da equipe.',
  },
  {
    id: 'modo_pratica',
    nome: 'Prática Livre',
    icon: '◎',
    objetivo: 'Explore a arena e teste equipamentos sem limite de tempo.',
    team: false,
    solo: true,
    bots: 0,
    opts: { arena: true, duration: false, rounds: false, difficulty: false },
    duracaoPadrao: 0,
    regras: 'Sem relógio e sem pontuação obrigatória. Ideal para testar movimentação e dispositivos.',
  },
];

export const MODE_BY_ID = Object.fromEntries(MODES.map(m => [m.id, m]));

export const DIFFICULTIES = [
  { id: 'facil',   nome: 'Fácil',   botSkill: 0.35, alvoVel: 0.7 },
  { id: 'normal',  nome: 'Normal',  botSkill: 0.6,  alvoVel: 1.0 },
  { id: 'dificil', nome: 'Difícil', botSkill: 0.85, alvoVel: 1.35 },
];
export const DIFF_BY_ID = Object.fromEntries(DIFFICULTIES.map(d => [d.id, d]));
