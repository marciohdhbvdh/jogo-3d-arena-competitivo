// cosmetics.js — itens cosmeticos (apenas visuais, SEM vantagem competitiva).
// Tipos: skin (de equipamento), trail (rastro), shield (escudo cosmetico),
// accessory (acessorio de avatar). Desbloqueaveis por desafios locais.

export const COSMETICS = [
  // --- Skins de equipamento (padrao ja desbloqueada em Profile) ---
  skin('skin_pulso_padrao', 'Pulso Padrão', 'dev_pulso', 'comum', 0x22d3ee, 'solido', null),
  skin('skin_pulso_brasa',  'Pulso Brasa',  'dev_pulso', 'raro', 0xf97316, 'brilho', 'Marque 50 alvos no treino.'),
  skin('skin_pulso_prisma', 'Pulso Prisma', 'dev_pulso', 'epico', 0xa855f7, 'iris', 'Vença 3 duelos.'),

  skin('skin_rajada_padrao', 'Rajada Padrão', 'dev_rajada', 'comum', 0x38bdf8, 'solido', null),
  skin('skin_rajada_limao',  'Rajada Limão',  'dev_rajada', 'raro', 0xa3e635, 'listras', 'Complete o percurso de saltos.'),

  skin('skin_facho_padrao', 'Facho Padrão', 'dev_facho', 'comum', 0x34f5c5, 'solido', null),
  skin('skin_facho_magma',  'Facho Magma',  'dev_facho', 'epico', 0xfb5a6a, 'brilho', 'Faça 30 marcações numa partida.'),

  skin('skin_orbe_padrao',  'Orbe Padrão',  'dev_orbe', 'comum', 0xa855f7, 'solido', null),
  skin('skin_orbe_aurora',  'Orbe Aurora',  'dev_orbe', 'lendario', 0x34f5c5, 'iris', 'Pontuação 40+ no Desafio de Tempo.'),

  skin('skin_lanca_padrao', 'Lança Padrão', 'dev_lanca', 'comum', 0xfbbf24, 'solido', null),
  skin('skin_lanca_pulsar', 'Lança Pulsar', 'dev_lanca', 'pulsar', 0x34f5c5, 'iris', 'Acerte 10 alvos distantes seguidos.'),

  // --- Rastros (trail) ---
  trail('trail_ciano',   'Rastro Ciano',   'comum', 0x22d3ee, null),
  trail('trail_magenta', 'Rastro Magenta', 'raro', 0xe24bbf, 'Conclua 5 partidas.'),
  trail('trail_solar',   'Rastro Solar',   'epico', 0xfbbf24, 'Vença uma partida por equipes.'),
  trail('trail_void',    'Rastro Vazio',   'lendario', 0xa855f7, 'Alcance 100 marcações totais.'),

  // --- Escudos cosmeticos ---
  shield('shield_basico', 'Escudo Básico', 'comum', 0x84cc16, null),
  shield('shield_hex',    'Escudo Hexa',   'raro', 0x22d3ee, 'Bloqueie 10 marcações.'),
  shield('shield_prisma', 'Escudo Prisma', 'epico', 0xa855f7, 'Conquiste 3 conquistas.'),

  // --- Acessorios de avatar ---
  accessory('acc_visor',  'Visor de Luz',  'raro', 0x22d3ee, 'Jogue sua primeira partida.'),
  accessory('acc_coroa',  'Coroa Pulsar',  'lendario', 0xfbbf24, 'Vença 10 duelos.'),
  accessory('acc_asas',   'Asas de Fóton', 'epico', 0x34f5c5, 'Complete todos os desafios de treino.'),
];

function skin(id, nome, deviceId, rarity, cor, padrao, unlock) {
  return { id, nome, tipo: 'skin', deviceId, rarity, cor, padrao, unlock,
    descricao: unlock ? `Variante para o equipamento. ${unlock}` : 'Variante padrão do equipamento.' };
}
function trail(id, nome, rarity, cor, unlock) {
  return { id, nome, tipo: 'trail', rarity, cor, unlock,
    descricao: 'Rastro luminoso ao correr e deslizar.' };
}
function shield(id, nome, rarity, cor, unlock) {
  return { id, nome, tipo: 'shield', rarity, cor, unlock,
    descricao: 'Aparência do escudo de energia (cosmético).' };
}
function accessory(id, nome, rarity, cor, unlock) {
  return { id, nome, tipo: 'accessory', rarity, cor, unlock,
    descricao: 'Acessório cosmético do avatar.' };
}

export const COSMETIC_BY_ID = Object.fromEntries(COSMETICS.map(c => [c.id, c]));

export const COSMETIC_TYPES = {
  skin:      { nome: 'Skins' },
  trail:     { nome: 'Rastros' },
  shield:    { nome: 'Escudos' },
  accessory: { nome: 'Acessórios' },
};
