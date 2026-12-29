// Liar's Dice on screen.
(() => {
  const L = Liar;
  const PIP = { 1: [[12, 12]], 2: [[7, 7], [17, 17]], 3: [[6.5, 6.5], [12, 12], [17.5, 17.5]], 4: [[7, 7], [17, 7], [7, 17], [17, 17]], 5: [[6.5, 6.5], [17.5, 6.5], [12, 12], [6.5, 17.5], [17.5, 17.5]], 6: [[7.5, 6], [16.5, 6], [7.5, 12], [16.5, 12], [7.5, 18], [16.5, 18]] };
  const die = (f, cls = '') => new Safe(`<svg class="die ${cls}" viewBox="0 0 24 24" role="img" aria-label="${f}"><rect x="1.5" y="1.5" width="21" height="21" rx="4.5"/>${PIP[f].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${f === 1 ? 3.6 : 2.25}"/>`).join('')}</svg>`);
  // Everyone's cup has a visor that shows how they're doing, never what they rolled.
  const EYES = { idle: 'M15 20v4M25 20v4', think: 'M12 22h5M23 22h5', sad: 'M12 20l5 3M28 20l-5 3', win: 'M12 24l2.500-4 2.500 4M23 24l2.500-4 2.500 4', out: 'M12 20l4 4m0-4l-4 4M24 20l4 4m0-4l-4 4' };
  const cup = mood => new Safe(`<svg class="cup ${mood}" viewBox="0 0 40 40" aria-hidden="true"><path class="body" d="M11 4h18l6 30q-15 5-30 0z"/><path class="visor" d="M9.500 16h21l1.500 11.500H8z"/><path class="eyes" d="${EYES[mood]}"/></svg>`);

  GAMES.push({
    id: 'liar', name: 'Liar’s Dice', tint: '#ff4fa3', art: ART.liar, min: 2, max: L.MAX, time: '10 to 30 min',
    blurb: 'Hide your dice, raise the bid and call out the liars. The last player with dice wins.',
    rules: [
      'Everyone starts with five dice and rolls them in secret.',
      'A bid is a claim about all the dice on the table, such as “at least five 4s”. On your turn, raise the bid or call the last bidder a liar.',
      'A raise is more dice of any face, or the same number of a higher face.',
      'When someone calls, every cup lifts. If the bid was true, the caller loses a die. If not, the bidder does. Whoever lost the die starts the next round.',
      '1s are wild: they count as every face, and nobody can bid on 1s. The host can turn this off.',
      'Lose all your dice and you’re out. The last player with dice wins.',
      'Each bot has its own bluffing style and a tell, and always plays the same way. Watch what it does when it bids.'
    ],
    options: [
      { id: 'dice', label: 'Dice each', values: [5, 6, 1, 2, 3, 4], show: v => v },
      { id: 'wild', label: '1s are wild', values: [true, false], show: v => v ? 'On' : 'Off' },
      { id: 'odds', label: 'Show the odds, for practice', values: [false, true], show: v => v ? 'On' : 'Off' }
    ],
    create: L.create, act: L.act, view: L.view, waiting: L.waiting, bot: L.bot, botMs: L.botMs, timer: L.timer, over: s => s.phase === 'over', winners: s => [s.win],

    mount(root, api) {
      root.innerHTML = '<div class="liar"><div class="ring"><div id="l-seats"></div><section id="l-mid"></section></div><section id="l-dock" class="dock"></section><section id="l-below"></section></div>';
      const [seats, mid, dock, below] = ['l-seats', 'l-mid', 'l-dock', 'l-below'].map(i => document.getElementById(i)), box = root.firstChild.firstChild;
      let s, me, names, people, key = '', sel = null, hidden = false;
      const name = i => i === me ? 'You' : names[i], verb = (i, you, they) => name(i) + ' ' + (i === me ? you : they), turn = () => me >= 0 && s.phase === 'bid' && s.turn === me;
      const bid = b => html`<span class="bid"><b>${b.q}</b><i>×</i>${die(b.f)}</span>`, all = () => L.total(s);
      const live = i => s.left[i] > 0;

      function seat(i) {
        const own = i === me, r = s.phase === 'reveal' && s.res, last = s.log.findLast(b => b.by === i), lost = r && r.loser === i, over = s.phase === 'over';
        const mood = over ? (i === s.win ? 'win' : 'out') : !live(i) ? 'out' : lost ? 'sad' : s.turn === i ? 'think' : 'idle';
        const count = html`<span class="pips" role="img" aria-label="${s.left[i]} dice left">${Array.from({ length: s.each }, (_, k) => html`<i class="${k < s.left[i] - (lost ? 1 : 0) ? '' : k < s.left[i] ? 'lost' : 'used'}"></i>`)}</span>`;
        const shown = s.dice[i]?.length ? html`<span class="dice ${r ? 'open' : ''}">${s.dice[i].map(d => die(d, r ? (d === r.f || s.wild && d === 1 ? 'hit' : 'off') : s.wild && d === 1 ? 'wild' : ''))}</span>` : '';
        const mine = own && !r && live(i) && !over;
        return html`<div class="seat ${s.turn === i ? 'turn' : ''} ${live(i) || over ? '' : 'out'} ${over && i === s.win ? 'best' : ''} ${lost ? 'hurt' : ''} ${own ? 'me' : ''}" style="--p:${NEON[i]}"><div class="nm">${badge(i)}<strong>${name(i)}</strong>${people[i].on ? '' : html`<small>away</small>`}${own ? count : ''}</div>
          <div class="body">${own && live(i) && !over ? '' : cup(mood)}${mine ? html`<button id="peek" class="dice" data-a="peek" aria-label="${hidden ? 'Show' : 'Hide'} your dice">${hidden ? s.dice[i].map(() => html`<span class="die blank">?</span>`) : shown}</button>`
            : r && shown ? shown : html`<span class="what">${own ? '' : count}${!live(i) ? html`<small>Out</small>` : last ? bid(last) : ''}</span>`}</div></div>`;
      }

      function middle() {
        const r = s.res, b = s.bid;
        if (s.phase === 'over') return html`<h1 class="won">${s.win === me ? 'You win!' : names[s.win] + ' wins!'}</h1><p class="sub">Last one with dice after ${s.round} rounds.</p>`;
        const head = html`<p class="phase"><b>Round ${s.round}</b><span>${all()} dice</span></p>`;
        if (s.phase === 'reveal') return html`${head}<div class="call"><strong>${r.ok ? 'It’s true!' : 'Liar!'}</strong></div><p class="sub">${verb(r.caller, 'called', 'called')} ${r.by === me ? 'you' : names[r.by]} on ${bid(r)}</p><p class="sub"><b>${r.count === 1 ? 'There is 1' : 'There are ' + r.count}</b>, so ${r.loser === me ? 'you lose' : names[r.loser] + ' loses'} a die.</p>`;
        if (!b) return html`${head}<div class="lead-in"><strong>${turn() ? 'You open' : names[s.turn] + ' opens'}</strong></div><p class="sub">Nobody has bid yet.</p>`;
        return html`${head}<div class="big">${bid(b)}</div><p class="sub">${verb(b.by, 'bid', 'bids')} at least ${b.q}. ${b.say ? html`<em>${names[b.by]} ${b.say}.</em>` : ''}</p>`;
      }

      const first = () => { const b = s.bid; return !b ? { q: 1, f: L.low(s) } : b.f < 6 ? { q: b.q, f: b.f + 1 } : b.q < all() ? { q: b.q + 1, f: b.f } : null; };
      const pc = v => { const q = Math.round(v * 100); return q < 1 && v > 0 ? 'under 1%' : q > 99 && v < 1 ? 'over 99%' : q + '%'; };
      function controls() {
        const wait = t => html`<p class="wait">${t}</p>`;
        if (s.phase === 'reveal') {
          const on = s.ready.filter(x => !x).length;
          return !live(me) ? wait('You’re out. Watch who cracks first.') : s.ready[me] ? wait(`Waiting for ${on === 1 ? 'one more player' : on + ' more players'} to look.`) : html`<button id="l-next" class="go wide" data-a="ready">Next round</button>`;
        }
        if (s.bots) return html`<p class="wait">Only bots are left.</p><button id="l-skip" class="wide" data-a="skip">Skip to the end</button>`;
        if (!live(me)) return wait('You’re out. Watch who cracks first.');
        if (!turn()) return wait(names[s.turn] + ' is thinking.');
        const x = sel, b = s.bid, down = x && x.q > 1 && (L.higher({ q: x.q - 1, f: x.f }, b) || b && x.q - 1 === b.q && b.f < 6);
        // On a short screen the table scrolls behind these buttons, so your dice are shown here too.
        return html`<div class="dice short">${hidden ? '' : s.dice[me].map(d => die(d, s.wild && d === 1 ? 'wild' : ''))}</div>${x ? html`<div class="step"><button id="q-" data-a="q" data-v="-1" ${down ? '' : 'disabled'} aria-label="One fewer">−</button><output aria-label="How many">${x.q}</output><button id="q+" data-a="q" data-v="1" ${x.q < all() ? '' : 'disabled'} aria-label="One more">+</button></div>
          <div class="faces" role="group" aria-label="Face">${[1, 2, 3, 4, 5, 6].filter(f => f >= L.low(s)).map(f => html`<button id="f${f}" data-a="f" data-v="${f}" aria-pressed="${x.f === f}" ${L.higher({ q: x.q, f }, b) || x.q < all() ? '' : 'disabled'}>${die(f)}</button>`)}</div>` : ''}
          <div class="row"><button id="l-bid" class="go wide" data-a="bid" ${x ? '' : 'disabled'}>${x ? html`Bid ${x.q} × ${die(x.f)}` : 'No higher bid'}</button><button id="l-call" class="no-go wide" data-a="call" ${b ? '' : 'disabled'}>Call liar</button></div>
          ${s.odds ? html`<p class="odds">${b ? `Their bid is ${pc(L.chance(s, b, me))} likely. ` : ''}${x ? `Yours is ${pc(L.chance(s, x, me))} likely.` : ''}</p>` : ''}`;
      }
      function under() {
        if (s.phase === 'over') { const l = s.secrets.flatMap((x, i) => x ? [{ ...x, i }] : []); return l.length ? html`<div class="panel"><h2>What the bots were hiding</h2><ul class="tells">${l.map(x => html`<li>${badge(x.i)}<span><b>${names[x.i]}</b> ${x.style}. When it bluffs, it usually ${x.tell}.</span></li>`)}</ul></div>` : ''; }
        return s.log.length ? html`<h3>Bids this round</h3><ol class="bids">${s.log.map(b => html`<li>${badge(b.by)}<strong>${name(b.by)}</strong>${bid(b)}${b.say ? html`<small>${b.say}</small>` : ''}</li>`).reverse()}</ol>` : '';
      }

      const DO = {
        peek() { hidden = !hidden; }, ready() { api.send({ t: 'ready' }); }, skip() { api.send({ t: 'skip' }); }, call() { api.send({ t: 'call' }); }, bid() { api.send({ t: 'bid', ...sel }); },
        q(v) { sel.q += +v; if (!L.higher(sel, s.bid)) sel.f = s.bid.f + 1; }, f(v) { sel.f = +v; if (!L.higher(sel, s.bid)) sel.q = s.bid.q + 1; }
      };
      root.onclick = e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { DO[b.dataset.a](b.dataset.v); paint(); } };
      function paint() {
        box.className = 'ring n' + s.n + (me < 0 ? ' watch' : ''); put(seats, ring(s.n, me, seat)); put(mid, middle()); put(below, under());
        dock.hidden = me < 0 || s.phase === 'over'; put(dock, dock.hidden ? '' : controls()); dock.classList.toggle('hot', turn());
      }
      return {
        render(state, seat_, list) { s = state; me = seat_; people = list; names = list.map(p => p.name); const k = s.round + '.' + s.log.length + s.phase; if (k !== key) { key = k; sel = s.phase === 'bid' ? first() : null; } paint(); },
        yourTurn: turn, close() { root.onclick = null; }
      };
    }
  });
})();
