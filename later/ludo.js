// Ludo: how it plugs into the site, and how it is drawn.
(() => {
  const L = Ludo, COLORS = ['#e23d3d', '#1f9d57', '#f0a800', '#2b6fe0'], NAMES = ['Red', 'Green', 'Yellow', 'Blue'];
  const PALE = ['#ffd9d4', '#cdf0d9', '#ffecb3', '#d3e2ff'];
  const star = (x, y) => {
    let d = ''; for (let k = 0; k < 10; k++) { const a = Math.PI * (k / 5 - .5), r = k % 2 ? .15 : .34; d += (k ? 'L' : 'M') + (x + r * Math.cos(a)).toFixed(3) + ' ' + (y + r * Math.sin(a)).toFixed(3); }
    return `<path d="${d}Z" fill="none" stroke="#1d1a2b" stroke-opacity=".45" stroke-width=".06"/>`;
  };
  function board() {
    let o = '<rect width="15" height="15" fill="#fff"/>';
    const sq = (r, c, f) => `<rect x="${c}" y="${r}" width="1" height="1" fill="${f}" stroke="#1d1a2b" stroke-opacity=".22" stroke-width=".04"/>`;
    L.TRACK.forEach(([r, c], i) => { o += sq(r, c, i % 13 === 0 ? COLORS[i / 13] : '#fff'); });
    L.LANE.forEach(([r, c, dr, dc], s) => { for (let k = 0; k < 5; k++) o += sq(r + dr * k, c + dc * k, COLORS[s]); });
    L.SAFE.forEach(i => { const [r, c] = L.TRACK[i]; o += star(c + .5, r + .5); });
    L.YARD.forEach(([r, c], s) => {
      o += `<rect x="${c}" y="${r}" width="6" height="6" fill="${COLORS[s]}"/><rect x="${c + 1}" y="${r + 1}" width="4" height="4" rx=".7" fill="#fff"/>`;
      for (let i = 0; i < 4; i++) { const [y, x] = L.cell(s, i, -1); o += `<circle cx="${x + .5}" cy="${y + .5}" r=".68" fill="${PALE[s]}"/><circle cx="${x + .5}" cy="${y + .5}" r=".68" fill="none" stroke="${COLORS[s]}" stroke-width=".08"/>`; }
    });
    ['6 6L7.5 7.5L6 9', '6 6L7.5 7.5L9 6', '9 6L7.5 7.5L9 9', '6 9L7.5 7.5L9 9'].forEach((d, s) => o += `<path d="M${d}Z" fill="${COLORS[s]}" stroke="#fff" stroke-width=".06"/>`);
    return o;
  }
  const pawn = c => `<ellipse cx="50" cy="90" rx="34" ry="9" fill="#1d1a2b" opacity=".28"/><path d="M18 86c0-16 16-18 20-40h24c4 22 20 24 20 40 0 9-64 9-64 0z" fill="${c}" stroke="#1d1a2b" stroke-width="5"/><circle cx="50" cy="30" r="22" fill="${c}" stroke="#1d1a2b" stroke-width="5"/><path d="M37 27a14 14 0 0 1 12-11" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".85"/>`;
  const cover = () => {
    const put = (s, i, p) => { const [r, c] = L.cell(s, i, p); return `<svg x="${c - .15}" y="${r - .45}" width="1.3" height="1.3" viewBox="0 0 100 100">${pawn(COLORS[s])}</svg>`; };
    return `<svg viewBox="0 0 15 15" aria-hidden="true">${board()}${put(1, 0, -1)}${put(1, 1, -1)}${put(0, 0, 16)}${put(0, 2, -1)}${put(0, 3, -1)}${put(1, 2, 5)}${put(2, 0, 4)}${put(2, 1, -1)}${put(2, 2, 52)}${put(3, 0, 9)}${put(3, 1, -1)}${put(3, 3, 0)}</svg>`;
  };
  const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
  const STEP = 130;
  const steps = m => m.from < 0 ? 1 : m.to - m.from;
  const animMs = s => s.last ? steps(s.last) * STEP + (s.last.hit.length ? 350 : 0) + 150 : 0;

  GAMES.push({
    id: 'ludo', name: 'Ludo', min: 2, max: 4, ground: '#b92a2f', time: '20 to 40 min',
    blurb: 'Roll, race four pieces home and send your friends back to the start.',
    rules: ['Roll a six to bring a piece out of the yard.', 'Land on someone else’s piece to send it back to their yard. Starred squares and the coloured start squares are safe.', 'You roll again after a six, a capture, or getting a piece home. Three sixes in a row ends your turn.', 'You need the exact number to reach the centre. The first to bring all four pieces home wins.'],
    cover, create: L.create, animMs,
    color: (s, seat) => COLORS[s.seats[seat]], colorName: (s, seat) => NAMES[s.seats[seat]],
    act(s, a) {
      if (a.t === 'roll') { const d = new Uint32Array(1); do crypto.getRandomValues(d); while (d[0] >= 4294967292); return L.roll(s, d[0] % 6 + 1); }
      return a.t === 'move' && L.move(s, a.i);
    },
    bot: s => s.phase === 'roll' ? { t: 'roll' } : { t: 'move', i: L.choose(s) },
    // Steps nobody has to click: a turn with no move, or a roll with only one real choice.
    timed(s) {
      if (s.phase === 'pass') return { ms: 1500, run: () => L.next(s) };
      const m = L.legal(s);
      if (m.length && new Set(m.map(i => s.tokens[s.turn][i])).size === 1) return { ms: 900, run: () => L.move(s, m[0]) };
    },
    status(s, name, mine) {
      if (s.phase === 'pass') return s.sixes === 3 ? 'Three sixes, so the turn is lost' : (mine ? 'You have' : name + ' has') + ' no move with a ' + s.die;
      if (s.phase === 'roll') return mine ? 'Your turn to roll' : name + ' is rolling';
      return mine ? 'Pick a piece to move ' + s.die : name + ' rolled a ' + s.die;
    },
    note: (s, seat) => s.tokens[seat].filter(p => p === L.HOME).length + ' of 4 home',
    mount(box, dock, send) {
      box.innerHTML = `<svg viewBox="0 0 15 15" role="img" aria-label="Ludo board">${board()}</svg><div class="pieces"></div>`;
      dock.innerHTML = '<button id="roll" class="big">Roll<span id="die" aria-hidden="true"></span></button>';
      const layer = box.lastChild, btn = dock.firstChild, die = btn.querySelector('#die');
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      let el = [], shown = null, state = null, mine = false, run = 0, rolling = 0;
      btn.onclick = () => { if (!btn.disabled) { btn.disabled = true; send({ t: 'roll' }); } };
      const face = n => { die.innerHTML = Array.from({ length: 9 }, (_, i) => `<i${PIPS[n].includes(i) ? ' class="on"' : ''}></i>`).join(''); };
      function place() {
        const at = {};
        shown.forEach((ts, w) => ts.forEach((p, i) => { const c = L.cell(state.seats[w], i, p); (at[c] ||= []).push([w, i, c]); }));
        for (const g of Object.values(at)) g.forEach(([w, i, c], k) => {
          const n = g.length, sz = n > 1 ? .82 : 1.12, off = n > 1 ? (k - (n - 1) / 2) * Math.min(.36, .9 / n) : 0, e = el[w][i];
          e.style.width = e.style.height = sz / .15 + '%';
          e.style.left = (c[1] + .5 + off - sz / 2) / .15 + '%'; e.style.top = (c[0] + .42 - sz / 2) / .15 + '%';
          e.style.zIndex = Math.round(c[0] * 10) + k;
        });
      }
      function choices() {
        const can = mine && !rolling ? L.legal(state) : [];
        el.forEach((r, w) => r.forEach((e, i) => { const ok = w === state.turn && can.includes(i); e.disabled = !ok; e.classList.toggle('can', ok); }));
        btn.disabled = !(mine && state.phase === 'roll');
      }
      const wait = ms => new Promise(r => setTimeout(r, ms));
      return {
        async render(s, my) {
          const old = state, id = ++run; state = s; mine = my;
          if (!old || old.tokens.length !== s.tokens.length || el.length !== s.tokens.length) {
            layer.replaceChildren(); shown = s.tokens.map(t => [...t]);
            el = s.tokens.map((ts, w) => ts.map((_, i) => {
              const b = document.createElement('button'); b.className = 'pawn'; b.setAttribute('aria-label', NAMES[s.seats[w]] + ' piece ' + (i + 1));
              b.innerHTML = `<svg viewBox="0 0 100 100">${pawn(COLORS[s.seats[w]])}</svg>`;
              b.onclick = () => send({ t: 'move', i }); layer.append(b); return b;
            }));
          }
          rolling = 0;
          if (old && s.die && s.seq !== old.seq && s.phase !== 'roll' && !s.last && !calm) {
            rolling = 1; choices(); die.classList.add('spin');
            for (let k = 0; k < 6; k++) { face(1 + Math.floor(Math.random() * 6)); await wait(60); if (id !== run) return; }
            rolling = 0;
          }
          die.classList.remove('spin'); face(s.die || 6);
          const m = s.last;
          if (m && old && s.seq !== old.seq && !calm) {
            btn.disabled = true; el.flat().forEach(e => { e.disabled = true; e.classList.remove('can'); });
            for (let p = m.from < 0 ? 0 : m.from + 1; p <= m.to; p++) { shown[m.who][m.i] = p; place(); await wait(STEP); if (id !== run) return; }
          }
          shown = s.tokens.map(t => [...t]); place(); choices();
        }
      };
    }
  });
})();
