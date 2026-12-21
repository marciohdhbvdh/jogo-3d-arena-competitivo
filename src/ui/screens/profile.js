// profile.js — perfil local: nome, estatísticas, recordes, conquistas; e ações
// de dados (redefinir progresso com confirmação, exportar backup). Mostra
// claramente o que é salvo. Sem conta externa e sem dados pessoais.
import { h, button, confirmModal, toast } from '../components.js';
import { CHALLENGES } from '../../game/training.js';
import { ACHIEVEMENTS } from '../../game/achievements.js';

export function create(app) {
  const P = app.profile;
  const body = h('div', { class: 'profile-body scroll' });

  const el = h('div', { class: 'overlay screen-pad' }, [
    h('div', { class: 'screen-head' }, [
      button('‹ Voltar', () => app.ui.show('title'), { cls: 'btn-ghost' }),
      h('h2', { class: 'h-screen', text: 'Perfil' }),
      h('div', { class: 'spacer' }),
    ]),
    body,
  ]);

  function render() {
    const d = P.data;
    body.innerHTML = '';

    // Nome.
    const nameInput = h('input', { type: 'text', class: 'ui-input focusable', value: d.name, maxlength: '18' });
    nameInput.addEventListener('change', () => { P.setName(nameInput.value); toast('Nome salvo', 'ok'); });
    body.append(h('div', { class: 'panel section' }, [
      h('div', { class: 'h-section', text: 'Jogador' }),
      h('div', { class: 'field' }, [h('div', { class: 'field-label', text: 'Nome' }), h('div', { class: 'field-control' }, [nameInput])]),
    ]));

    // Estatísticas.
    const st = d.stats;
    body.append(h('div', { class: 'panel section' }, [
      h('div', { class: 'h-section', text: 'Estatísticas' }),
      h('div', { class: 'stats-grid' }, [
        statTile('Partidas', st.matches),
        statTile('Vitórias', st.wins),
        statTile('Marcações', st.tags),
        statTile('Tempo', formatTime(st.playSeconds)),
        statTile('Faíscas', d.sparks, '✦'),
        statTile('Cosméticos', d.unlocked.length),
      ]),
    ]));

    // Recordes de treino.
    const bestRows = CHALLENGES.map(c => {
      const b = d.bests[c.id];
      return h('div', { class: 'best-row' }, [
        h('span', { text: c.nome }),
        h('span', { class: 'mono', text: b != null ? (c.unit ? b + ' ' + c.unit : b) : '—' }),
      ]);
    });
    body.append(h('div', { class: 'panel section' }, [
      h('div', { class: 'h-section', text: 'Recordes de Treino' }),
      ...bestRows,
    ]));

    // Conquistas.
    body.append(h('div', { class: 'panel section' }, [
      h('div', { class: 'h-section', text: `Conquistas (${d.achievements.length}/${ACHIEVEMENTS.length})` }),
      h('div', { class: 'ach-grid' }, ACHIEVEMENTS.map(a => {
        const got = d.achievements.includes(a.id);
        return h('div', { class: `ach ${got ? 'got' : ''}` }, [
          h('div', { class: 'ach-ico', text: got ? '🏆' : '🔒' }),
          h('div', {}, [h('div', { class: 'ach-name', text: a.nome }), h('div', { class: 'faint', text: a.desc })]),
        ]);
      })),
    ]));

    // Dados salvos + ações.
    body.append(h('div', { class: 'panel section' }, [
      h('div', { class: 'h-section', text: 'Dados' }),
      h('p', { class: 'faint', text: 'Salvos localmente neste navegador: nome, preferências de interface e controle, cosméticos desbloqueados, equipamento visual, recordes, estatísticas e conquistas. Nenhum dado é enviado para servidores.' }),
      h('div', { class: 'row wrap', style: { gap: '0.5em', marginTop: '0.6em' } }, [
        button('Exportar backup', exportBackup, { cls: 'btn-ghost', icon: '⭳' }),
        button('Redefinir progresso', resetProgress, { cls: 'btn-danger', icon: '⚠' }),
      ]),
    ]));
  }

  function statTile(label, value, icon = '') {
    return h('div', { class: 'stat-tile' }, [
      h('div', { class: 'stat-val mono', text: (icon ? icon + ' ' : '') + value }),
      h('div', { class: 'stat-label muted', text: label }),
    ]);
  }

  function exportBackup() {
    try {
      const data = P.exportBackup();
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = h('a', { href: url, download: 'pulsar-backup.json' });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast('Backup exportado', 'ok');
    } catch (e) { toast('Não foi possível exportar', 'err'); }
  }

  async function resetProgress() {
    if (await confirmModal('Redefinir progresso', 'Isso apaga cosméticos, recordes e estatísticas deste perfil. Esta ação não pode ser desfeita. Continuar?', { danger: true, confirmLabel: 'Apagar tudo' })) {
      P.reset(); app.audio.play('error'); toast('Progresso redefinido', 'warn'); render();
    }
  }

  return { el, onShow() { render(); } };
}

function formatTime(s) {
  s = Math.round(s);
  const m = Math.floor(s / 60);
  if (m < 60) return m + 'm';
  return Math.floor(m / 60) + 'h ' + (m % 60) + 'm';
}
