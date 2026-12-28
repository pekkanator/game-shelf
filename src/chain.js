// Chain Auction on screen: the table everyone sees, and the controls for the person holding the phone.
(() => {
  const C = Chain, NEON = ['#00e5ff', '#ff4fd8', '#fcee0a', '#39ff88', '#ff8a2b', '#b59bff'], LAST = C.N - 1;
  const coin = n => html`<span class="coin">${n}</span>`, coins = n => n + (n === 1 ? ' coin' : ' coins');
  const kind = v => typeof v === 'number' ? 'num' : 'op';
  const tile = (v, size = '', cls = '') => html`<span class="tile ${v === '?' ? 'sec' : kind(v)} ${size} ${cls}">${v}</span>`;
  const show = ([n, d]) => n % d ? (Math.trunc(n * 100 / d) / 100).toString().replace('-', '−') : String(n / d).replace('-', '−');
  const list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1);

  GAMES.push({
    id: 'chain', name: 'Chain Auction', min: 6, max: 6, time: 'about 30 min',
    blurb: 'Bid for tiles, trade with friends, guess their secret numbers and build a sum as close to 10 as you can.',
    rules: [
      'Everyone gets a secret number from 1 to 12 and 20 coins. All six secret numbers are different.',
      'There are four auctions. Rounds 1 and 3 are for operations: two +, two −, one × and one ÷. Rounds 2 and 4 are for the numbers 1 to 12, six at a time.',
      'You’re bidding to pick first. Bidding goes round in player order, and each bid must beat the last. Once you pass, you’re out of that auction. Only the winner pays.',
      'The winner picks a tile, then everyone else picks for free in descending player number. The winner also opens the next auction. If nobody bids, whoever opened picks first for free.',
      'After each round you can trade tiles and coins. Swap an operation for an operation and a number for a number, so everyone keeps the same count. Secret numbers can’t be traded.',
      'After round 4, everyone guesses everyone else’s secret number. Then, from player 6 down to player 1, the guesses about each player are shown and that player builds an equation from all five tiles.',
      '× and ÷ are worked out before + and −, with no brackets. Decimals are cut off, so 10.75 counts as 10.',
      'Equation points: 10 scores 20. 9 or 11 scores 15. 8 or 12 scores 11. 7 or 13 scores 8. 6 or 14 scores 6. 5 or 15 scores 5. Anything else scores 0.',
      'You also get 3 points for each secret number you guess, lose 3 for each player who guesses yours, and get 1 for every coin you have left.',
      'Ties go to the equation closer to 10. If two are equally close, the lower one wins.'
    ],
    cover: () => html`<span class="coverrow">${['?', '×', 3, '−', 5].map(v => tile(v, 'm'))}</span>`,
    create: C.create, act: C.act, more: C.more, view: C.view, waiting: C.waiting, bot: C.bot, botMs: C.botMs, timer: C.timer,
    over: s => s.phase === 'over', winners: s => s.results.filter(r => r.place === 1).map(r => r.seat),

    mount(root, api) {
      root.innerHTML = '<div class="chain"><div id="c-top"></div><div id="c-players" class="players"></div><section id="c-mid"></section><section id="c-dock"></section><details id="c-log"><summary>History</summary><ol></ol></details></div>';
      const [top, players, mid, dock, log] = ['c-top', 'c-players', 'c-mid', 'c-dock', 'c-log'].map(i => document.getElementById(i));
      let s, me, names, people, host, key = '', due = 0, hidden = false;
      let amount = 1, draft = null, guess = Array(6).fill(0), target = 0, eq = null, sel = -1;

      const name = i => i === me ? 'You' : names[i], turn = () => s.turn === me && me >= 0;
      const mine = k => C.hand(s, me, k), byId = id => id === 'S' ? (s.secret[me] ?? '?') : s.tiles.find(t => t.id === id).v;
      const badge = i => html`<b class="no" style="--p:${NEON[i]}">${i + 1}</b>`;
      const inEq = i => { const e = s.eq[i], v = id => id === 'S' ? (s.secret[i] ?? '?') : s.tiles.find(t => t.id === id).v; return [e.n[0], e.o[0], e.n[1], e.o[1], e.n[2]].map(id => html`<span class="tile ${id === 'S' ? 'sec' : kind(v(id))}">${v(id)}</span>`); };

      function card(i) {
        const p = s.phase, cls = [s.turn === i && 'turn', p === 'bid' && s.passed[i] && 'out', i === me && 'me'].filter(Boolean).join(' ');
        const tag = p === 'bid' ? (s.high?.seat === i ? html`<em class="lead">${s.high.amount}</em>` : s.passed[i] ? html`<em>pass</em>` : s.bids[i] ? html`<em>${s.bids[i]}</em>` : '')
          : p === 'trade' && s.ready[i] || p === 'guess' && s.guessed[i] ? html`<em class="ok" aria-label="Ready">✓</em>` : '';
        const hand = s.eq[i] ? inEq(i) : [tile('?'), ...C.hand(s, i, 'num').map(t => tile(t.v)), ...C.hand(s, i, 'op').map(t => tile(t.v))];
        return html`<div class="pl ${cls}" style="--p:${NEON[i]}"><div>${badge(i)}<strong>${name(i)}</strong>${people[i].kind === 'bot' ? html`<small>bot</small>` : people[i].on ? '' : html`<small>away</small>`}${coin(s.coins[i])}</div><div class="hand">${hand}${tag}</div></div>`;
      }
      const offerText = o => {
        const side = (l, c) => [...l.map(id => tile(byId(id))), c > 0 ? html`<span class="plus">and</span>${coin(c)}` : ''];
        return html`<p>${badge(o.from)}<span>${name(o.from)} ${o.from === me ? 'offer' : 'offers'}</span>${side(o.give, o.pay)}<span>to ${o.to === me ? 'you' : names[o.to]} for</span>${side(o.get, -o.pay)}</p>`;
      };
      const did = e => {
        if (e.t === 'won') return e.n ? `${name(e.a)} won the auction for ${coins(e.n)}` : `Nobody bid, so ${e.a === me ? 'you pick' : names[e.a] + ' picks'} first for free`;
        if (e.t === 'took') return `${name(e.a)} took ${e.v}`;
        const pay = Math.abs(e.pay), g = [...e.give, ...(e.pay > 0 ? [coins(pay)] : [])], h = [...e.get, ...(e.pay < 0 ? [coins(pay)] : [])];
        return `${name(e.a)} gave ${list(g)} to ${e.b === me ? 'you' : names[e.b]} for ${list(h)}`;
      };

      function middle() {
        const p = s.phase, who = s.turn >= 0 && names[s.turn];
        if (p === 'bid' || p === 'pick') {
          const can = p === 'pick' && turn(), row = s.tiles.filter(t => t.r === s.round);
          const line = p === 'bid' ? (s.high ? html`<strong>${s.high.amount}</strong><span>${s.high.seat === me ? 'You lead' : names[s.high.seat] + ' leads'} the bidding</span>` : html`<span>No bids yet. The winner picks first.</span>`)
            : html`<span>${can ? 'Pick your tile' : who + ' is picking'}</span>`;
          return html`<div class="pool">${row.map(t => t.by !== null ? html`<span class="tile l ${t.k} gone">${t.v}<i style="--p:${NEON[t.by]}">${t.by + 1}</i></span>`
            : can ? html`<button id="t${t.id}" class="tile l ${t.k} can" data-a="pick" data-v="${t.id}" aria-label="Pick ${t.v}">${t.v}</button>` : tile(t.v, 'l'))}</div><div class="line ${p}">${line}</div>`;
        }
        if (p === 'trade') {
          const done = s.log.filter(e => e.t === 'trade' && e.r === s.round), my = o => o.to === me ? 0 : o.from === me ? 1 : 2;
          return html`<div class="offers">${[...s.offers].sort((a, b) => my(a) - my(b)).map(o => html`<div class="offer ${o.to === me ? 'forme' : ''}">${offerText(o)}${o.to === me ? html`<div class="row"><button id="y${o.id}" class="go" data-a="yes" data-v="${o.id}">Accept</button><button id="n${o.id}" data-a="no" data-v="${o.id}">Decline</button></div>`
            : o.from === me ? html`<button id="n${o.id}" data-a="no" data-v="${o.id}">Take it back</button>` : ''}</div>`)}
            ${done.map(e => html`<p class="done">${did(e)}</p>`)}${!s.offers.length && !done.length ? html`<p class="dim">No offers yet. Anyone can trade tiles and coins.</p>` : ''}</div>`;
        }
        if (p === 'guess') return html`<div class="line"><strong>${s.guessed.filter(Boolean).length} of 6</strong><span>have locked in their guesses</span></div>`;
        if (p === 'build' && turn()) return '';
        if (p === 'build') return html`<div class="about"><p>Guesses at ${who}’s secret number</p><div class="chips">${s.guess.map((g, i) => i === s.turn ? '' : html`<span>${badge(i)}<small>${name(i)}</small>${tile(g[s.turn], 'm')}</span>`)}</div></div>`;
        const win = s.results.filter(r => r.place === 1).map(r => r.seat);
        return html`<h1 class="won">${win.length > 1 ? list(win.map(name)) + ' tie!' : win[0] === me ? 'You win!' : names[win[0]] + ' wins!'}</h1><ol class="results">${s.results.map((r, k) => html`<li style="--p:${NEON[r.seat]};--d:${k}" class="${r.seat === me ? 'me' : ''}"><b class="place">${r.place}</b><div>
          <div class="who">${badge(r.seat)}<strong>${name(r.seat)}</strong></div><div class="sum">${inEq(r.seat)}<span>= ${show(r.v)}${r.v[0] % r.v[1] ? html`, so ${String(r.whole).replace('-', '−')}` : ''}</span></div>
          <div class="parts"><span>Equation ${r.eq}</span><span>Guesses ${r.right ? '+' + 3 * r.right : 0}</span><span>Found out ${r.caught ? '−' + 3 * r.caught : 0}</span><span>Coins ${r.coins ? '+' + r.coins : 0}</span></div></div><b class="total">${String(r.total).replace('-', '−')}</b></li>`)}</ol>`;
      }

      const step = (id, label, value, lo, hi) => html`<div class="step"><button id="${id}-" data-a="${id}" data-v="-1" ${lo ? 'disabled' : ''} aria-label="Less">−</button><output aria-label="${label}">${value}</output><button id="${id}+" data-a="${id}" data-v="1" ${hi ? 'disabled' : ''} aria-label="More">+</button></div>`;
      function trader() {
        const d = draft, theirs = C.hand(s, d.to), ops = l => l.filter(id => kind(byId(id)) === 'op').length, count = l => [ops(l), l.length - ops(l)];
        const a = count(d.give), b = count(d.get), ok = d.give.length && a.join() === b.join();
        const opt = (t, side) => html`<button id="${side}${t.id}" class="tile m ${t.k} ${d[side].includes(t.id) ? 'on' : ''}" data-a="${side}" data-v="${t.id}" aria-pressed="${d[side].includes(t.id)}">${t.v}</button>`;
        return html`<div class="trader"><div class="chips pickers">${s.coins.map((_, i) => i === me ? '' : html`<button id="to${i}" data-a="to" data-v="${i}" aria-pressed="${d.to === i}">${badge(i)}<small>${names[i]}</small></button>`)}</div>
          <div class="sides"><div><p>You give</p><div class="tiles">${mine().map(t => opt(t, 'give'))}</div></div><div><p>You get</p><div class="tiles">${theirs.map(t => opt(t, 'get'))}</div></div></div>
          <div class="pay">${step('pay', 'Coins', d.pay ? coins(Math.abs(d.pay)) : 'No coins', d.pay <= -s.coins[d.to], d.pay >= s.coins[me])}<span>${d.pay > 0 ? 'You pay ' + names[d.to] : d.pay < 0 ? names[d.to] + ' pays you' : 'Press + to add coins, − to ask for some'}</span></div>
          <div class="row"><button id="send" class="go" data-a="send" ${ok ? '' : 'disabled'}>Send offer</button><button id="undraft" data-a="undraft">Cancel</button></div>
          ${ok || !d.give.length && !d.get.length ? '' : html`<p class="dim">Swap the same number of operations and of numbers.</p>`}</div>`;
      }
      function controls() {
        if (s.phase === 'over') return '';
        if (me < 0) return html`<p class="wait">You’re watching. Secret numbers stay hidden until the end.</p>`;
        const p = s.phase, who = s.turn >= 0 && names[s.turn];
        const own = html`<div class="own"><button id="peek" class="tile m sec" data-a="peek" aria-label="${hidden ? 'Show' : 'Hide'} your secret number">${hidden ? '?' : s.secret[me]}</button><span class="tiles">${mine('num').map(t => tile(t.v, 'm'))}${mine('op').map(t => tile(t.v, 'm'))}</span>${coin(s.coins[me])}</div>`;
        const wait = t => html`${own}<p class="wait">${t}</p>`;
        if (p === 'bid') {
          if (!turn()) return wait((s.passed[me] ? 'You’ve passed. ' : '') + who + ' is bidding.');
          const lo = (s.high?.amount || 0) + 1; amount = Math.max(lo, Math.min(amount, s.coins[me]));
          return html`${own}<div class="row bidrow">${step('amt', 'Your bid', amount, amount <= lo, amount >= s.coins[me])}<button id="bid" class="go" data-a="bid">Bid ${amount}</button><button id="pass" class="no-go" data-a="pass">Pass</button></div>`;
        }
        if (p === 'pick') return wait(turn() ? (s.start === me ? 'You won the auction. Pick any tile.' : 'Your turn. Pick a tile above.') : who + ' is picking a tile.');
        if (p === 'trade') return draft ? html`${own}${trader()}` : html`${own}<div class="row"><button id="trade" class="${s.ready[me] ? '' : 'alt'}" data-a="draft">Offer a trade</button>${s.ready[me] ? html`<button id="ready" data-a="ready" data-v="">Keep trading</button>` : html`<button id="ready" class="go" data-a="ready" data-v="1">I’m done</button>`}${host ? html`<button id="more" data-a="more" aria-label="Add one minute">+1 min</button>` : ''}</div>`;
        if (p === 'guess') {
          if (s.guessed[me]) return wait('Your guesses are locked in.');
          const left = guess.filter((g, i) => i !== me && !g).length;
          return html`<p class="ask">What are their secret numbers?</p><div class="chips pickers">${s.coins.map((_, i) => i === me ? '' : html`<button id="g${i}" data-a="target" data-v="${i}" aria-pressed="${target === i}">${badge(i)}<small>${names[i]}</small><span class="tile m sec">${guess[i] || '?'}</span></button>`)}</div>
            <div class="keys">${Array.from({ length: 12 }, (_, k) => html`<button id="k${k + 1}" data-a="key" data-v="${k + 1}" aria-pressed="${guess[target] === k + 1}" ${s.secret[me] === k + 1 ? 'disabled' : ''}>${k + 1}</button>`)}</div>
            <button id="lock" class="go wide" data-a="lock" ${left ? 'disabled' : ''}>${left ? left + ' to go' : 'Lock in guesses'}</button>`;
        }
        if (!turn()) return wait(who + ' is building an equation.' + (s.eq[me] ? '' : s.turn - me === 1 ? ' You’re next.' : ''));
        eq ||= { n: ['S', ...mine('num').map(t => t.id)], o: mine('op').map(t => t.id) };
        const v = C.value(eq.n.map(byId), eq.o.map(byId)), n = k => html`<button id="n${k}" class="tile l ${eq.n[k] === 'S' ? 'sec' : 'num'} ${sel === k ? 'on' : ''}" data-a="num" data-v="${k}" aria-pressed="${sel === k}">${byId(eq.n[k])}</button>`, o = k => html`<button id="o${k}" class="tile l op" data-a="swap">${byId(eq.o[k])}</button>`;
        return html`<div class="thinks"><small>They guessed</small>${s.guess.map((g, i) => i === me ? '' : html`<span>${badge(i)}${tile(g[me])}</span>`)}</div><div class="maker">${n(0)}${o(0)}${n(1)}${o(1)}${n(2)}</div><p class="equals"><strong>= ${show(v)}</strong><span>${v[0] % v[1] ? 'Counts as ' + String(C.whole(v)).replace('-', '−') + '. ' : ''}${C.points(v)} points</span></p><button id="lock" class="go wide" data-a="build">Lock it in</button><p class="dim hint">Tap two numbers to swap them. Tap an operation to swap the operations.</p>`;
      }

      const DO = {
        peek() { hidden = !hidden; }, amt(v) { amount += +v; }, bid() { api.send({ t: 'bid', n: amount }); }, pass() { api.send({ t: 'pass' }); }, pick(v) { api.send({ t: 'pick', id: v }); },
        draft() { draft = { to: me ? 0 : 1, give: [], get: [], pay: 0 }; }, undraft() { draft = null; },
        to(v) { draft = { ...draft, to: +v, get: [], pay: Math.max(draft.pay, -s.coins[v]) }; }, pay(v) { draft.pay += +v; },
        give(v) { flip(draft.give, v); }, get(v) { flip(draft.get, v); },
        send() { api.send({ t: 'offer', ...draft }); draft = null; }, yes(v) { api.send({ t: 'answer', id: +v, yes: true }); }, no(v) { api.send({ t: 'answer', id: +v, yes: false }); },
        ready(v) { api.send({ t: 'ready', on: !!v }); }, more() { api.more(); },
        target(v) { target = +v; }, key(v) { guess[target] = +v; const next = [1, 2, 3, 4, 5].map(k => (target + k) % 6).find(i => i !== me && !guess[i]); if (next !== undefined) target = next; },
        lock() { api.send({ t: 'guess', g: Array.from({ length: 6 }, (_, i) => i === me ? null : guess[i]) }); },
        num(v) { v = +v; if (sel < 0) sel = v; else { [eq.n[sel], eq.n[v]] = [eq.n[v], eq.n[sel]]; sel = -1; } }, swap() { eq.o.reverse(); }, build() { api.send({ t: 'build', ...eq }); }
      };
      const flip = (l, v) => { const i = l.indexOf(v); if (i < 0) l.push(v); else l.splice(i, 1); };
      root.onclick = e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { DO[b.dataset.a](b.dataset.v); paint(); } };

      const PHASE = { bid: 'Auction', pick: 'Pick tiles', trade: 'Trading', guess: 'Guess the secrets', build: 'Equations', over: 'Final scores' };
      const tick = () => { const c = document.getElementById('c-clock'); if (!c) return; const t = Math.max(0, Math.ceil((due - Date.now()) / 1000)); c.textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); c.classList.toggle('low', t <= 15); };
      const timer = setInterval(tick, 500);
      function paint() {
        const p = s.phase, r = s.round;
        put(top, html`<span class="rounds" aria-hidden="true">${[1, 2, 3, 4].map(i => html`<i class="${i < r || 'bid pick trade'.indexOf(p) < 0 ? 'full' : i === r ? 'now' : ''}"></i>`)}</span><b>${PHASE[p]}</b><span>${'bid pick trade'.includes(p) ? `Round ${r} of 4, ${r % 2 ? 'operations' : 'numbers'}` : ''}</span>${p === 'trade' ? html`<time id="c-clock"></time>` : ''}`);
        players.hidden = p === 'over'; put(players, p === 'over' ? '' : html`${s.coins.map((_, i) => card(i))}`);
        put(mid, middle()); put(dock, controls()); dock.hidden = p === 'over';
        dock.classList.toggle('hot', me >= 0 && (turn() || p === 'trade' && s.offers.some(o => o.to === me) || p === 'guess' && !s.guessed[me])); dock.dataset.p = p;
        put(log.lastChild, html`${[...s.log].reverse().map(e => html`<li><small>Round ${e.r}</small> ${did(e)}</li>`)}`); tick();
      }
      return {
        render(state, seat, list_, opts) {
          s = state; me = seat; people = list_; names = people.map(p => p.name); host = opts.host; due = Date.now() + s.left;
          const k = s.phase + s.round; if (k !== key) { key = k; amount = 1; draft = null; guess = Array(6).fill(0); target = me === 0 ? 1 : 0; eq = null; sel = -1; }
          if (draft) { const has = (id, i) => s.tiles.find(t => t.id === id)?.by === i; draft.give = draft.give.filter(id => has(id, me)); draft.get = draft.get.filter(id => has(id, draft.to)); }
          paint();
        },
        yourTurn: () => me >= 0 && (turn() || s.phase === 'guess' && !s.guessed[me]),
        intro: () => me < 0 || s.phase === 'over' ? null : html`<p>You’re player</p><b class="no huge" style="--p:${NEON[me]}">${me + 1}</b><p>Your secret number is</p><span class="tile sec xl">${s.secret[me]}</span><p>Don’t let anyone see it. You have 20 coins, and player 1 bids first.</p>`,
        close() { clearInterval(timer); root.onclick = null; }
      };
    }
  });
})();
