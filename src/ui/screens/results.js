// results.js — resumo de rodada e resultado final. Permite repetir a partida com
// as mesmas opções ou voltar ao lobby. Também usado para o fim do treino.
import { h, button } from '../components.js';
import { bus } from '../../core/events.js';

export function create(app) {
  const title = h('h2', { class: 'h-screen' });
  const outcome = h('div', { class: 'res-outcome' });
  const bodyWrap = h('div', { class: 'res-body' });
  const actions = h('div', { class: 'res-actions' });

  const el = h('div', { class: 'overlay results-screen' }, [
    h('div', { class: 'results-card panel' }, [title, outcome, bodyWrap, actions]),
  ]);

  let last = null;

  bus.on('match:results', (d) => { last = { kind: 'match', d }; });
  bus.on('training:done', (d) => { last = { kind: 'training', d }; });

  function render() {
    bodyWrap.innerHTML = ''; actions.innerHTML = '';
    if (!last) return;
    if (last.kind === 'match') renderMatch(last.d);
    else renderTraining(last.d);
  }

  function renderMatch(d) {
    title.textContent = 'Resultado — ' + d.mode.nome;
    outcome.textContent = d.outcome;
    outcome.className = 'res-outcome ' + (d.win ? 'win' : (d.outcome === 'Empate' ? 'tie' : 'lose'));

    if (d.team) {
      bodyWrap.append(h('div', { class: 'res-teams' }, [
        teamBox('Ciano', d.teamScore.A, '#22d3ee', d.teamScore.A >= d.teamScore.B),
        h('div', { class: 'vs', text: 'VS' }),
        teamBox('Magenta', d.teamScore.B, '#e24bbf', d.teamScore.B > d.teamScore.A),
      ]));
    }
    const table = h('div', { class: 'res-table' });
    table.append(h('div', { class: 'res-th' }, [h('span', { text: '#' }), h('span', { text: 'Participante' }), h('span', { text: 'Marcações' })]));
    d.standings.forEach((s, i) => {
      table.append(h('div', { class: `res-tr ${s.isPlayer ? 'me' : ''}` }, [
        h('span', { class: 'mono', text: (i + 1) }),
        h('span', {}, [s.isBot ? h('span', { class: 'bot-tag', text: 'BOT ' }) : null, h('span', { text: s.name }),
          s.team != null ? h('span', { class: 'team-dot', style: { background: s.team === 0 ? '#22d3ee' : '#e24bbf' } }) : null]),
        h('span', { class: 'mono', text: s.score }),
      ]));
    });
    bodyWrap.append(table);
    bodyWrap.append(h('div', { class: 'res-sparks', html: `Faíscas ganhas: <b>✦ ${d.sparks}</b>` }));

    actions.append(
      button('Jogar novamente', () => app.restartSession(), { cls: 'btn-primary', icon: '↻' }),
      button('Trocar modo', () => app.quitToMenu('modeselect'), { cls: 'btn-accent' }),
      button('Voltar ao Lobby', () => app.quitToHub(), { cls: 'btn-ghost' }),
    );
  }

  function renderTraining(d) {
    title.textContent = 'Treino — ' + d.challenge.nome;
    outcome.textContent = d.free ? 'Prática concluída' : (d.isRecord ? '★ Novo recorde!' : 'Concluído');
    outcome.className = 'res-outcome ' + (d.isRecord ? 'win' : 'tie');
    const best = app.profile.data.bests[d.challenge.id];
    bodyWrap.append(h('div', { class: 'res-big mono', text: d.unit === 's' ? d.value.toFixed(2) + 's' : d.value + ' pts' }));
    if (!d.free) bodyWrap.append(h('div', { class: 'muted', text: 'Melhor pessoal: ' + (best != null ? (d.unit === 's' ? best.toFixed(2) + 's' : best + ' pts') : '—') }));
    actions.append(
      button('Repetir', () => app.restartSession(), { cls: 'btn-primary', icon: '↻' }),
      button('Outros desafios', () => app.quitToMenu('training'), { cls: 'btn-accent' }),
      button('Voltar ao Lobby', () => app.quitToHub(), { cls: 'btn-ghost' }),
    );
  }

  return { el, onShow() { render(); } };
}

function teamBox(name, score, color, lead) {
  return h('div', { class: `team-box ${lead ? 'lead' : ''}`, style: { borderColor: color } }, [
    h('div', { class: 'team-name', style: { color }, text: name }),
    h('div', { class: 'team-score mono', text: score }),
  ]);
}
