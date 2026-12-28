// Two-player games on a grid: Four in a Row and Reversi.
(() => {
  const INK = '#1d1a2b';
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function search(game, s, depth, me, a = -1e9, b = 1e9) {
    if (s.phase === 'over' || !depth) return game.score(s, me) * (s.phase === 'over' ? 1 + depth : 1);
    const max = s.turn === me; let best = max ? -1e9 : 1e9;
    for (const m of game.moves(s)) {
      const n = structuredClone(s); game.play(n, m); const v = search(game, n, depth - 1, me, a, b);
      if (max) { if (v > best) best = v; if (v > a) a = v; } else { if (v < best) best = v; if (v < b) b = v; }
      if (a >= b) break;
    }
    return best;
  }
  function think(game, s, depth) {
    let top = -1e9, out = [];
    for (const m of game.moves(s)) {
      const n = structuredClone(s); game.play(n, m); const v = search(game, n, depth - 1, s.turn);
      if (v > top) { top = v; out = [m]; } else if (v === top) out.push(m);
    }
    return { t: 'play', m: pick(out) };
  }
  const start = cells => ({ board: Array(cells).fill(-1), turn: Math.floor(Math.random() * 2), phase: 'move', places: [], line: [], last: -1, draw: false, seq: 0 });
  const act = game => (s, a) => a.t === 'play' && s.phase === 'move' && game.moves(s).includes(a.m) && (game.play(s, a.m), true);

  /* Four in a Row: 7 columns, 6 rows, square = row * 7 + column, row 0 at the top. */
  const LINES = [];
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]])
    if (r + dr * 3 < 6 && c + dc * 3 < 7 && c + dc * 3 >= 0) LINES.push([0, 1, 2, 3].map(k => (r + dr * k) * 7 + c + dc * k));
  const four = {
    moves: s => [3, 2, 4, 1, 5, 0, 6].filter(c => s.board[c] < 0),
    play(s, c) {
      let r = 5; while (s.board[r * 7 + c] >= 0) r--;
      const at = r * 7 + c; s.board[at] = s.turn; s.last = at; s.seq++;
      const won = LINES.filter(l => l.includes(at) && l.every(x => s.board[x] === s.turn));
      if (won.length) { s.line = [...new Set(won.flat())]; s.places = [s.turn, 1 - s.turn]; s.phase = 'over'; }
      else if (s.board.every(x => x >= 0)) { s.draw = true; s.phase = 'over'; }
      else s.turn = 1 - s.turn;
    },
    score(s, me) {
      if (s.phase === 'over') return s.draw ? 0 : s.places[0] === me ? 1e4 : -1e4;
      let v = 0;
      for (const l of LINES) { let a = 0, b = 0; for (const x of l) if (s.board[x] === me) a++; else if (s.board[x] >= 0) b++; if (!b) v += a * a; else if (!a) v -= b * b; }
      return v;
    }
  };
  const FC = ['#ffc21a', '#e8402f'];
  const disc = (c, r, f) => `<circle cx="${c + .5}" cy="${r + .5}" r=".4" fill="${f}"/><circle cx="${c + .5}" cy="${r + .5}" r=".27" fill="none" stroke="${INK}" stroke-opacity=".22" stroke-width=".05"/>`;
  const holes = Array.from({ length: 42 }, (_, i) => `M${i % 7 + .1} ${(i / 7 | 0) + .5}a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0z`).join('');
  const rack = `<path fill-rule="evenodd" fill="#2360dd" d="M0 0H7V6H0z${holes}"/><path d="${holes}" fill="none" stroke="#143c94" stroke-width=".05"/>`;
  const sample4 = '..........................0...0110..10110'.padStart(42, '.');
  GAMES.push({
    id: 'four', name: 'Four in a Row', min: 2, max: 2, ground: '#1a45a8', time: '5 min',
    blurb: 'Drop discs and be the first to line up four.',
    rules: ['Take turns dropping a disc into one of the seven columns. It falls to the lowest free space.', 'Line up four of your colour across, down or diagonally to win.', 'If the board fills up first, it’s a draw.'],
    cover: () => `<svg viewBox="0 0 7 6" aria-hidden="true"><rect width="7" height="6" fill="#0f2f78"/>${[...sample4].map((v, i) => v === '.' ? '' : disc(i % 7, i / 7 | 0, FC[v])).join('')}${rack}</svg>`,
    create: () => start(42), animMs: () => 450, act: act(four), bot: s => think(four, s, 5), timed: () => null, logic: four,
    color: (s, p) => FC[p], colorName: (s, p) => ['Yellow', 'Red'][p],
    status: (s, name, mine) => mine ? 'Your turn, pick a column' : name + ' is choosing', note: () => '',
    mount(box, dock, send) {
      box.innerHTML = `<svg viewBox="0 0 7 6" role="img" aria-label="Four in a Row board"><rect width="7" height="6" fill="#0f2f78"/><g></g>${rack}<g></g></svg><div class="cols">${[1, 2, 3, 4, 5, 6, 7].map(n => `<button aria-label="Column ${n}"></button>`).join('')}</div>`;
      const [discs, marks] = box.querySelectorAll('g'), btns = [...box.querySelectorAll('button')]; let seq = -1;
      btns.forEach((b, c) => b.onclick = () => send({ t: 'play', m: c }));
      return {
        render(s, mine) {
          const fresh = seq >= 0 && s.seq !== seq; seq = s.seq;
          discs.innerHTML = s.board.map((v, i) => v < 0 ? '' : `<g${fresh && i === s.last ? ` class="drop" style="--from:${-(i / 7 | 0) - 1}px"` : ''}>${disc(i % 7, i / 7 | 0, FC[v])}</g>`).join('');
          marks.innerHTML = s.line.map(i => `<circle cx="${i % 7 + .5}" cy="${(i / 7 | 0) + .5}" r=".4" fill="none" stroke="#fff" stroke-width=".1"/>`).join('');
          btns.forEach((b, c) => { b.disabled = !mine || s.board[c] >= 0; b.style.setProperty('--c', FC[s.turn]); });
        }
      };
    }
  });

  /* Reversi: 8 x 8, square = row * 8 + column. */
  const DIRS = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const WEIGHT = [100, -20, 10, 5, 5, 10, -20, 100, -20, -50, -2, -2, -2, -2, -50, -20, 10, -2, 1, 1, 1, 1, -2, 10, 5, -2, 1, 0, 0, 1, -2, 5];
  const weight = i => WEIGHT[i < 32 ? i : (7 - (i >> 3)) * 8 + i % 8];
  function flips(b, who, at) {
    if (b[at] >= 0) return [];
    const out = [];
    for (const [dr, dc] of DIRS) {
      let r = (at >> 3) + dr, c = at % 8 + dc; const row = [];
      while (r >= 0 && r < 8 && c >= 0 && c < 8 && b[r * 8 + c] === 1 - who) { row.push(r * 8 + c); r += dr; c += dc; }
      if (row.length && r >= 0 && r < 8 && c >= 0 && c < 8 && b[r * 8 + c] === who) out.push(...row);
    }
    return out;
  }
  const open = (s, who) => s.board.map((_, i) => i).filter(i => flips(s.board, who, i).length);
  const count = (s, p) => s.board.filter(v => v === p).length;
  const rev = {
    moves: s => s.phase === 'move' ? open(s, s.turn) : [],
    play(s, at) {
      const f = flips(s.board, s.turn, at); [at, ...f].forEach(i => s.board[i] = s.turn);
      s.last = at; s.line = f; s.seq++; s.skipped = false;
      if (open(s, 1 - s.turn).length) s.turn = 1 - s.turn;
      else if (open(s, s.turn).length) s.skipped = true;
      else { s.phase = 'over'; const a = count(s, 0), b = count(s, 1); if (a === b) s.draw = true; else s.places = a > b ? [0, 1] : [1, 0]; }
    },
    score(s, me) {
      if (s.phase === 'over') return s.draw ? 0 : s.places[0] === me ? 1e4 : -1e4;
      let v = 0; s.board.forEach((p, i) => { if (p >= 0) v += p === me ? weight(i) : -weight(i); });
      return v + 6 * (open(s, me).length - open(s, 1 - me).length);
    }
  };
  const RC = [INK, '#fff'];
  const stone = (i, f) => `<circle cx="${i % 8 + .53}" cy="${(i >> 3) + .56}" r=".4" fill="#0b3d27"/><circle cx="${i % 8 + .5}" cy="${(i >> 3) + .5}" r=".4" fill="${f}"/><path d="M${i % 8 + .25} ${(i >> 3) + .42}a.28 .28 0 0 1 .22-.2" fill="none" stroke="${f === INK ? '#777391' : '#cfd3e2'}" stroke-width=".06" stroke-linecap="round"/>`;
  const felt = '<rect width="8" height="8" fill="#23935f"/><path d="' + [1, 2, 3, 4, 5, 6, 7].map(i => `M${i} 0V8M0 ${i}H8`).join('') + '" stroke="#0f5c39" stroke-width=".05"/>' + [[2, 2], [2, 6], [6, 2], [6, 6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".09" fill="#0f5c39"/>`).join('');
  const sampleR = '..................0.1.....01110....01000...1101......1..........';
  GAMES.push({
    id: 'reversi', name: 'Reversi', min: 2, max: 2, ground: '#12633f', time: '15 min',
    blurb: 'Trap rows of discs to flip them. It isn’t over until the last square.',
    rules: ['Place a disc so that a line of your opponent’s discs is trapped between it and another of yours. The trapped discs flip to your colour.', 'Every move must flip at least one disc. If you can’t, your turn is skipped.', 'When neither player can move, whoever has the most discs wins.'],
    cover: () => `<svg viewBox="0 0 8 8" aria-hidden="true">${felt}${[...sampleR].map((v, i) => v === '.' ? '' : stone(i, RC[v])).join('')}</svg>`,
    create() { const s = start(64); s.board[27] = s.board[36] = 1; s.board[28] = s.board[35] = 0; s.turn = 0; return s; },
    animMs: () => 400, act: act(rev), bot: s => think(rev, s, 3), timed: () => null, logic: rev,
    color: (s, p) => RC[p], colorName: (s, p) => ['Black', 'White'][p],
    status: (s, name, mine) => (s.skipped ? 'No move for the other side. ' : '') + (mine ? 'Your turn, pick a dotted square' : name + ' is choosing'),
    note: (s, p) => count(s, p) + ' discs',
    mount(box, dock, send) {
      box.innerHTML = `<svg viewBox="0 0 8 8" role="img" aria-label="Reversi board">${felt}<g></g></svg><div class="cells">${Array.from({ length: 64 }, (_, i) => `<button aria-label="Row ${(i >> 3) + 1}, column ${i % 8 + 1}"></button>`).join('')}</div>`;
      const g = box.querySelector('g'), btns = [...box.querySelectorAll('button')]; let seq = -1;
      btns.forEach((b, i) => b.onclick = () => send({ t: 'play', m: i }));
      return {
        render(s, mine) {
          const fresh = seq >= 0 && s.seq !== seq; seq = s.seq; const can = mine ? rev.moves(s) : [];
          g.innerHTML = s.board.map((v, i) => v < 0 ? '' : `<g${fresh && (i === s.last || s.line.includes(i)) ? ' class="flip"' : ''}>${stone(i, RC[v])}</g>`).join('') + (s.last >= 0 ? `<circle cx="${s.last % 8 + .5}" cy="${(s.last >> 3) + .5}" r=".09" fill="#e8402f"/>` : '');
          btns.forEach((b, i) => { b.disabled = !can.includes(i); });
        }
      };
    }
  });
})();
