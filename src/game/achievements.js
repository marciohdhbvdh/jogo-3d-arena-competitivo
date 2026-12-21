// achievements.js — lista de conquistas esportivas (metas locais). A concessão
// é feita pelo código nos eventos relevantes (MatchManager / Training).
export const ACHIEVEMENTS = [
  { id: 'ach_first_match', nome: 'Estreia', desc: 'Jogue sua primeira partida.' },
  { id: 'ach_win_duel',    nome: 'Primeira Vitória', desc: 'Vença um duelo.' },
  { id: 'ach_tags_100',    nome: 'Centena de Luz', desc: 'Acumule 100 marcações no total.' },
  { id: 'ach_sharp',       nome: 'Pontaria', desc: 'Faça 40+ no Desafio de Tempo.' },
  { id: 'ach_team_win',    nome: 'Trabalho de Equipe', desc: 'Vença uma partida por equipes.' },
  { id: 'ach_train_all',   nome: 'Treinador', desc: 'Registre recorde em todos os desafios de treino.' },
];

export const ACH_BY_ID = Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, a]));

// Avalia conquistas acumulativas após qualquer mudança de perfil.
export function evaluateCumulative(profile) {
  const d = profile.data;
  if (d.stats.tags >= 100) profile.grantAchievement('ach_tags_100');
}
