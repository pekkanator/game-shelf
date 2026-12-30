// Plays Word Impostor between several browsers: npm i peer playwright, then node e2e-impostor.js
const { chromium } = require('playwright'), { PeerServer } = require('peer'), http = require('http'), fs = require('fs'), A = require('assert');
(async () => {
  PeerServer({ port: 9002, host: '127.0.0.1', path: '/' });
  http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(fs.readFileSync(__dirname + '/docs/index.html')); }).listen(8082, '127.0.0.1');
  const b = await chromium.launch({ executablePath: process.env.CHROME }), errs = [], url = 'http://localhost:8082/', log = t => console.log(Math.round(performance.now() / 1000) + 's', t);
  const mk = async (width = 390, height = 664) => {
    const c = await b.newContext({ viewport: { width, height } });
    await c.addInitScript(() => { window.PACE = .05; window.AWAY_MS = 1200; window.PEER_OPTIONS = { host: 'localhost', port: 9002, path: '/', config: { iceServers: [] } }; });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.stack)); return p;
  };
  // Bots from another game leave, as this one needs people
  const H = await mk(); await H.goto(url); await H.fill('#name', 'Kev'); await H.click('.sign[data-v=liar]'); await H.click('#playthis'); await H.waitForFunction(() => code); await H.click('#fill0'); await H.click('#fill0'); await H.click('#game-impostor');
  A.equal(await H.evaluate(() => room.players.length), 1); A(!await H.isVisible('#fill')); A(await H.isDisabled('#start')); A(await H.isDisabled('#opt-votes') === false); A.equal(await H.$$eval('#opt-votes option', l => l.length), 1);
  const c0 = await H.evaluate(() => code), F = [];
  for (const [name, how, w, h] of [['Ana', 'join'], ['Ben', 'join', 320, 568], ['Cy', 'join'], ['Dee', 'join', 820, 1100], ['Sam', 'watch', 1180, 745]]) {
    const p = await mk(w, h); await p.goto(url); await p.fill('#name', name); await p.fill('#joincode', c0); await p.click('#' + how); await p.waitForSelector('#lobby:not([hidden])', { timeout: 15000 }); F.push(p);
  }
  const all = [H, ...F]; let leaks = 0, checks = 0;
  A.deepEqual(await H.$$eval('#opt-votes option', l => l.map(x => x.value)), ['1', '2', '3']); A.equal(await H.inputValue('#opt-votes'), '3'); await H.click('#opt-jester'); A.deepEqual(await H.$$eval('#opt-lang2 option', l => l.map(x => x.value)), ['none', 'zh', 'ja']); await H.selectOption('#opt-lang2', 'zh'); await H.selectOption('#opt-hint', 'word'); await H.selectOption('#opt-theme', 'job');
  await F[0].waitForFunction(() => /JesterOn/.test(document.querySelector('#opts').textContent)); A.equal(await F[0].$('#opts select'), null);
  const check = async list => {
    const secret = await H.evaluate(() => ({ word: room.s.word, role: room.s.role, who: room.who, over: room.s.phase === 'over', vote: room.s.phase === 'vote' }));
    await Promise.all(list.map(async p => {
      const r = await p.evaluate(() => ({ s: pub.s, me: pub.who.indexOf(me), text: document.body.innerText, wide: document.documentElement.scrollWidth > innerWidth })); checks++; const t = JSON.stringify(r.s);
      if (r.wide) { leaks++; console.log('too wide'); } if (secret.over || r.s.phase === 'over') return;
      const knows = r.me >= 0 && secret.role[r.me] !== 'impostor'; if (!knows && t.includes(JSON.stringify(secret.word[0])) || r.me < 0 && r.s.card || r.s.roles.some((x, i) => x && !r.s.out[i])) { leaks++; console.log('leak', t); }
    }));
  };
  const tap = p => p.evaluate(() => { for (const q of ['#i-seen:not(:disabled)', '#i-said', '#i-go', '#i-vote:not(:disabled)', '.seat.can', '[data-p=cards] #i-card.shut']) { const l = [...document.querySelectorAll(q)]; if (l.length && l[0].offsetParent) { l[Math.random() * l.length | 0].click(); return; } } });
  const until = async (f, ms, list = all) => { const t = Date.now(); while (!await H.evaluate(f)) { if (Date.now() - t > ms) throw Error('timeout ' + f + await H.evaluate(() => JSON.stringify(room.s))); await Promise.all(list.map(tap)); await check(list); } };

  await H.click('#start'); for (const p of all) await p.waitForSelector('#play:not([hidden])'); await H.waitForSelector('#i-card'); A(!await H.isVisible('#i-dock .open')); A(await H.isDisabled('#i-seen')); A(!await F[4].isVisible('#i-dock')); await check(all);
  await until(() => room.s.phase === 'vote', 20000); await F[1].reload(); await F[1].waitForSelector('#play:not([hidden])', { timeout: 15000 });
  // A tie leaves only the tied players to vote for
  await H.evaluate(() => { const s = room.s, n = s.n; for (let i = 0; i < n; i++) Impostor.act(s, i, { t: 'vote', v: i < 2 ? 1 - i : i === 4 ? 2 : i % 2 }); changed(); }); A.deepEqual(await H.evaluate(() => room.s.tied), [0, 1]);
  await F[0].waitForFunction(() => pub.s.tied); await Promise.all(all.map(async p => { const [seat, can] = await p.evaluate(() => [pub.who.indexOf(me), document.querySelectorAll('.seat.can').length]); A.equal(can, seat < 0 ? 0 : seat < 2 ? 1 : 2); }));
  await until(() => room.s.phase === 'over', 40000); await H.waitForTimeout(200); log('voted: ' + await F[4].textContent('.won')); A.equal(await F[4].textContent('.big-word'), await H.evaluate(() => room.s.word.join('')));

  // Play again gives a new word. Someone leaving doesn't stop the game.
  const w1 = await H.evaluate(() => room.s.word); await H.click('#again'); A.notDeepEqual(await H.evaluate(() => room.s.word), w1); await F[2].waitForSelector('#i-card'); await F[2].click('#leave'); await F[2].click('#leave');
  const rest = all.filter(p => p !== F[2]); await until(() => room.s.phase === 'over', 60000, rest); log('finished without the player who left');

  // Voting out loud, in Japanese, run by a host who only watches
  await H.click('#back'); await H.click('#sit0'); await H.click('#opt-voting'); A(!await H.isVisible('#opt-votes')); await H.selectOption('#opt-lang', 'ja'); A.equal(await H.inputValue('#opt-lang2'), 'zh'); await F[4].click('[data-a=sit]'); await H.waitForFunction(() => playing().length >= 4); await H.click('#start');
  await F[0].waitForSelector('.impostor[lang=ja]'); await until(() => room.s.phase === 'talk', 20000, rest.slice(1)); A.equal(await H.evaluate(() => room.who.indexOf(0)), -1); const before = await H.evaluate(() => room.s.turn); await H.click('#i-next'); A.notEqual(await H.evaluate(() => room.s.turn), before);
  await until(() => room.s.phase === 'chat', 20000, rest.slice(1)); A.equal(await F[0].$('#i-reveal'), null); await H.click('#i-again'); await until(() => room.s.phase === 'chat', 20000, rest.slice(1)); await H.click('#i-reveal'); A.equal(await H.evaluate(() => room.s.phase), 'chat'); await H.click('#i-reveal');
  await F[0].waitForSelector('.answer'); log('out loud: ' + (await F[0].textContent('.answer'))); A((await F[0].textContent('.answer')).includes('インポスター'));
  log(`views checked ${checks}, leaks ${leaks}, errors ${errs}`); A.equal(leaks, 0); A.equal(errs.length, 0); process.exit();
})().catch(e => { console.error(e); process.exit(1); });
