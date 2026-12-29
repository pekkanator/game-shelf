// Black or White on screen.
(() => {
  const D = Duel;
  const white = v => v === 'w' || typeof v === 'number' && D.colour(v) === 1;
  const tile = (v, size = '', cls = '') => html`<span class="bw ${white(v) ? 'white' : 'black'} ${size} ${cls}" aria-label="${white(v) ? 'White' : 'Black'} ${typeof v === 'number' ? v : 'tile, number hidden'}">${typeof v === 'number' ? v : ''}</span>`;

  GAMES.push({
    id: 'duel', name: 'Black or White', tint: '#d6cdff', art: ART.duel, min: 2, max: 2, time: '5 to 10 min', levels: ['Beginner', 'Intermediate', 'Hard'],
    blurb: 'A duel of hidden numbers. You find out who won each round, but never what they played.',
    rules: [
      'Each player has nine tiles, 0 to 8. Even tiles are black and odd tiles are white.',
      'The leader plays a tile face down. The other player sees only its colour, then answers with one of their own.',
      'The higher number scores a point. You’re told who won, but the numbers stay secret until the game ends.',
      'The winner leads the next round. On a tie nobody scores, and the same player leads again.',
      'Each tile can be used once. Most points after nine rounds wins. The game stops early if the player behind can’t catch up.'
    ],
    create: D.create, act: D.act, view: D.view, waiting: D.waiting, bot: D.bot, botMs: D.botMs, timer: D.timer, over: s => s.phase === 'over', winners: D.winners,

    mount(root, api) {
      root.innerHTML = '<div class="duel"><div class="ring n2"><div id="d-seats"></div><section id="d-mid"></section></div><section id="d-dock" class="dock"></section></div>';
      const [seats, mid, dock] = ['d-seats', 'd-mid', 'd-dock'].map(i => document.getElementById(i));
      let s, me, names, people, sel = null;
      const name = i => i === me ? 'You' : names[i], turn = () => me >= 0 && s.turn === me;

      function seat(i) {
        const [b, w] = s.left[i], over = s.phase === 'over', best = over && s.score[i] > s.score[1 - i];
        return html`<div class="seat ${s.turn === i ? 'turn' : ''} ${best ? 'best' : ''} ${i === me ? 'me' : ''}" style="--p:${NEON[i]}"><div class="nm">${badge(i)}<strong>${name(i)}</strong>${people[i].on ? '' : html`<small>away</small>`}<b class="score" aria-label="${s.score[i]} points">${s.score[i]}</b></div>
          <div class="left" role="img" aria-label="${b} black and ${w} white tiles left">${[0, 1, 2, 3, 4].map(k => html`<i class="black ${k < b ? '' : 'used'}"></i>`)}${[0, 1, 2, 3].map(k => html`<i class="white ${k < w ? '' : 'used'}"></i>`)}</div></div>`;
      }
      function says() {
        const last = s.rounds.at(-1), them = i => name(1 - i);
        if (s.phase === 'over') { const [a, b] = s.score, w = a > b ? 0 : 1; return a === b ? [`Dead even, ${a} all`, 'Every tile is now face up.'] : [w === me ? 'You win!' : names[w] + ' wins!', `${Math.max(a, b)} to ${Math.min(a, b)}. Every tile is now face up.`]; }
        if (s.phase === 'result') return last.w < 0 ? ['It’s a tie', `No point. ${name(last.lead)} ${last.lead === me ? 'lead' : 'leads'} again.`] : [last.w === me ? 'You win the round' : names[last.w] + ' wins the round', `${name(last.w)} ${last.w === me ? 'lead' : 'leads'} next.`];
        const led = s.plays[1 - s.turn];
        if (led === null) return turn() ? ['You lead', `${them(me)} will see only the colour.`] : [names[s.turn] + ' leads', 'Waiting for a tile.'];
        const c = white(led) ? 'white' : 'black';
        return turn() ? [`${names[1 - me]} played ${c}`, 'Beat it, or drop a tile you can afford to lose.'] : [`${name(1 - s.turn)} played ${c}`, `${names[s.turn]} is choosing an answer.`];
      }
      function middle(order) {
        const over = s.phase === 'over', done = over || s.phase === 'result', last = s.rounds.at(-1), [head, sub] = says();
        return html`<p class="phase"><b>Round ${Math.min(9, s.rounds.length + (done ? 0 : 1))}</b><span>of 9</span></p>
          <div class="arena">${order.map(i => s.plays[i] === null ? html`<span class="bw slot big"></span>` : tile(s.plays[i], 'big', done && last.w === i ? 'took' : ''))}</div>
          <div class="says" role="status"><strong class="${over ? 'won-line' : ''}">${head}</strong><span>${sub}</span></div>
          <table class="past" aria-label="Rounds so far"><tbody>${order.map(i => html`<tr><th scope="row">${badge(i)}</th>${D.TILES.map(k => { const r = s.rounds[k]; return html`<td>${r ? tile(r.t[i], 'mini', r.w === i ? 'took' : '') : html`<span class="bw slot mini"></span>`}</td>`; })}</tr>`)}</tbody></table>`;
      }
      function controls() {
        const hand = s.hands[me], can = turn(), key = v => html`<button id="d${v}" data-v="${v}" class="bw ${white(v) ? 'white' : 'black'} ${sel === v ? 'on' : ''}" aria-pressed="${sel === v}" ${hand.includes(v) && s.phase !== 'over' ? '' : 'disabled'} aria-label="${white(v) ? 'White' : 'Black'} ${v}">${v}</button>`;
        return html`<div class="hand9">${[0, 2, 4, 6, 8, 1, 3, 5, 7].map(key)}</div><button id="d-go" class="go wide" ${can && sel !== null ? '' : 'disabled'}>${sel !== null ? (can ? 'Play ' + sel : sel + ' is ready') : can ? 'Pick a tile' : s.phase === 'result' ? 'Next round coming up' : names[1 - me] + ' is choosing'}</button>`;
      }
      root.onclick = e => {
        const b = e.target.closest('button'); if (!b || b.disabled) return;
        if (b.id === 'd-go') { api.send({ t: 'play', v: sel }); sel = null; } else sel = sel === +b.dataset.v ? null : +b.dataset.v;
        paint();
      };
      function paint() {
        const order = me === 0 ? [1, 0] : [0, 1].map(i => me === 1 ? i : 1 - i);
        put(seats, ring(2, me, seat)); put(mid, middle(order)); dock.hidden = me < 0 || s.phase === 'over'; put(dock, dock.hidden ? '' : controls()); dock.classList.toggle('hot', turn());
      }
      return {
        render(state, seat_, list) { s = state; me = seat_; people = list; names = list.map(p => p.name); if (me >= 0 && !s.hands[me].includes(sel)) sel = null; paint(); },
        yourTurn: turn, close() { root.onclick = null; }
      };
    }
  });
})();
