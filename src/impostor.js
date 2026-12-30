// Word Impostor on screen, in English, Traditional Chinese or Japanese.
(() => {
  const I = Impostor, LANG = { en: 'English', zh: '繁體中文', ja: '日本語' }, TAG = { en: 'en', zh: 'zh-Hant', ja: 'ja' };
  const THEME = {
    en: { food: 'Food and drink', object: 'Everyday objects', place: 'Places', hobby: 'Hobbies and sports', job: 'Occupations' },
    zh: { food: '食物與飲料', object: '日常用品', place: '地點', hobby: '嗜好、活動與運動', job: '職業' },
    ja: { food: '食べ物と飲み物', object: '身の回りの物', place: '場所', hobby: '趣味・遊び・スポーツ', job: '職業' }
  };
  const TEXT = {
    en: {
      you: 'You', away: 'away', out: 'Out', round: (r, k) => k ? `Round ${r} of ${k}` : `Round ${r}`,
      role: { villager: 'Villager', impostor: 'Impostor', jester: 'Jester' }, goal: { villager: 'Find the impostor without giving the word away.', impostor: 'You don’t know the word. Blend in and survive.', jester: 'Act suspicious. You win if you’re voted out.' },
      tap: 'Tap to see your card', hide: 'Tap to hide', word: 'The word is', theme: 'The theme is', hint: 'Your hint is', blank: 'No hint',
      look: 'Check your card', lookSub: 'Don’t let anyone else see your screen.', seen: 'I’ve seen it', left: k => k === 1 ? 'Waiting for 1 more player.' : `Waiting for ${k} more players.`,
      turnYou: 'Your turn', turn: n => `${n}’s turn`, say: 'Say one word or phrase out loud.', said: 'I’ve said it', next: 'Next player', listen: n => `Listen to ${n}.`,
      revote: 'It’s a tie', revoteSub: l => `Vote again for ${l.join(', ').replace(/, ([^,]*)$/, ' or $1')}. If it’s still tied, nobody goes out.`, vote: 'Who is the impostor?', voteSub: 'Talk it over, then tap a player to vote.', choose: 'Tap a player at the table', lock: n => `Vote for ${n}`, locked: 'Your vote is locked in.', youOut: 'You’re out. Keep the word to yourself.',
      chat: 'Time to vote', chatSub: 'Talk it over and vote out loud.', chatWait: 'The host reveals the answer when you’re ready.', again: 'Another round', reveal: 'Reveal', sure: 'Tap again to reveal',
      gone: n => `${n} is out`, goneYou: 'You’re out', was: 'Not the impostor, just a villager.', tie: 'Nobody is out', tieSub: 'The vote didn’t settle on one player.', votes: k => k === 1 ? '1 vote left.' : `${k} votes left.`, go: 'Next round',
      won: { villager: 'Villagers win!', impostor: 'The impostor wins!', jester: 'The jester wins!' }, answer: 'The answer', imp: 'Impostor', jest: 'Jester'
    },
    zh: {
      you: '你', away: '離線', out: '出局', round: (r, k) => k ? `第 ${r} 輪，共 ${k} 輪` : `第 ${r} 輪`,
      role: { villager: '村民', impostor: '臥底', jester: '小丑' }, goal: { villager: '找出臥底，但別洩漏詞語。', impostor: '你不知道詞語。混進大家，撐到最後。', jester: '表現得可疑一點。被投出局你就贏了。' },
      tap: '點一下查看你的卡片', hide: '點一下隱藏', word: '詞語是', theme: '主題是', hint: '你的提示是', blank: '沒有提示',
      look: '查看你的卡片', lookSub: '別讓其他人看到你的螢幕。', seen: '我看完了', left: k => `還在等 ${k} 位玩家。`,
      turnYou: '輪到你了', turn: n => `輪到 ${n}`, say: '大聲說出一個詞或短語。', said: '我說完了', next: '下一位', listen: n => `聽聽 ${n} 怎麼說。`,
      revote: '平手', revoteSub: l => `再投一次，只能選 ${l.join('、')}。如果還是平手，就沒有人出局。`, vote: '誰是臥底？', voteSub: '討論一下，再點選一位玩家投票。', choose: '點選桌上的玩家', lock: n => `投給 ${n}`, locked: '你已經投票了。', youOut: '你出局了。別把詞語說出來。',
      chat: '投票時間', chatSub: '討論一下，然後當場投票。', chatWait: '大家準備好後，由房主公布答案。', again: '再來一輪', reveal: '公布答案', sure: '再點一次公布',
      gone: n => `${n} 出局`, goneYou: '你出局了', was: '不是臥底，只是村民。', tie: '沒有人出局', tieSub: '投票沒有選出一位玩家。', votes: k => `還剩 ${k} 次投票。`, go: '下一輪',
      won: { villager: '村民獲勝！', impostor: '臥底獲勝！', jester: '小丑獲勝！' }, answer: '答案', imp: '臥底', jest: '小丑'
    },
    ja: {
      you: 'あなた', away: '切断中', out: '脱落', round: (r, k) => k ? `ラウンド ${r} / ${k}` : `ラウンド ${r}`,
      role: { villager: '村人', impostor: 'インポスター', jester: 'ジェスター' }, goal: { villager: 'お題をばらさずに、インポスターを見つけよう。', impostor: 'お題を知らないのはあなただけ。うまく紛れて生き残ろう。', jester: '怪しくふるまおう。投票で追放されたら勝ち。' },
      tap: 'タップしてカードを見る', hide: 'タップして隠す', word: 'お題', theme: 'テーマ', hint: 'ヒント', blank: 'ヒントなし',
      look: 'カードを確認', lookSub: '画面をほかの人に見せないで。', seen: '確認した', left: k => `あと${k}人を待っています。`,
      turnYou: 'あなたの番', turn: n => `${n}の番`, say: '言葉をひとつ、声に出して言おう。', said: '言った', next: '次の人へ', listen: n => `${n}の言葉を聞こう。`,
      revote: '同票', revoteSub: l => `${l.join('、')}の中から選んで、もう一度投票。また同票なら脱落者なし。`, vote: 'インポスターは誰？', voteSub: '話し合ってから、プレイヤーをタップして投票。', choose: 'プレイヤーをタップ', lock: n => `${n}に投票`, locked: '投票しました。', youOut: '脱落しました。お題は秘密にしてね。',
      chat: '投票の時間', chatSub: '話し合って、その場で投票しよう。', chatWait: '準備ができたら、ホストが答えを公開します。', again: 'もう1周', reveal: '答えを公開', sure: 'もう一度タップで公開',
      gone: n => `${n}が脱落`, goneYou: 'あなたが脱落', was: 'インポスターではなく、村人でした。', tie: '脱落者なし', tieSub: '投票で1人に決まりませんでした。', votes: k => `残りの投票は${k}回。`, go: '次のラウンド',
      won: { villager: '村人の勝ち！', impostor: 'インポスターの勝ち！', jester: 'ジェスターの勝ち！' }, answer: '答え', imp: 'インポスター', jest: 'ジェスター'
    }
  };
  const onOff = v => v ? 'On' : 'Off';

  GAMES.push({
    id: 'impostor', name: 'Word Impostor', tint: '#39ff88', art: ART.impostor, min: I.MIN, max: I.MAX, time: '5 to 15 min', noBots: true,
    blurb: 'Everyone gets the same secret word except the impostor. Say one word each, then work out who is faking it.',
    rules: [
      'Each phone secretly shows its player’s role. Villagers get a word. The impostor doesn’t, but can get a hint.',
      'Take turns saying a single word or phrase out loud. Prove that you know the word without giving it away.',
      'Once everyone has spoken, vote. Whoever gets the most votes is out. On a tie, everyone votes again between the tied players. If that ties too, nobody goes, but the vote is used up.',
      'Villagers win if the impostor is voted out. The impostor wins by surviving every vote.',
      'With the jester on, one player who knows the word is trying to get voted out. If that happens, the jester wins and the game ends.',
      'Before you start, pick how many votes there are: at most two fewer than the number of players. Playing in person? Turn voting in the app off and vote out loud.',
      'There are no bots, because everyone talks. Play in the same room or on a call.',
      'Friends who read different languages? Add a second one, and every card shows both.'
    ],
    options: [
      { id: 'lang', label: 'Language', values: ['en', 'zh', 'ja'], show: v => LANG[v] },
      { id: 'lang2', label: 'Second language', values: (n, now) => ['none', ...Object.keys(LANG).filter(l => l !== now.lang)], show: v => LANG[v] || 'None' },
      { id: 'theme', label: 'Words', values: ['all', ...I.THEMES], show: v => v === 'all' ? 'All themes' : THEME.en[v] },
      { id: 'hint', label: 'Impostor’s hint', values: ['theme', 'word', 'off'], show: v => ({ off: 'None', theme: 'The theme', word: 'A related word' })[v] },
      { id: 'jester', label: 'Jester', values: [false, true], show: onOff },
      { id: 'voting', label: 'Vote in the app', values: [true, false], show: onOff },
      { id: 'votes', label: 'Number of votes', values: n => { const l = Array.from({ length: n - 2 }, (_, i) => i + 1), usual = Math.min(3, n - 2); return [usual, ...l.filter(v => v !== usual)]; }, show: v => v, when: o => o.voting }
    ],
    create: I.create, act: I.act, run: I.run, view: I.view, waiting: I.waiting, bot: I.bot, botMs: I.botMs, timer: I.timer, over: s => s.phase === 'over', winners: I.winners,

    mount(root, api) {
      root.innerHTML = '<div class="impostor"><div class="ring"><div id="i-seats"></div><section id="i-mid"></section></div><section id="i-dock" class="dock"></section></div>';
      const [seats, mid, dock] = ['i-seats', 'i-mid', 'i-dock'].map(i => document.getElementById(i)), box = root.firstChild, table = box.firstChild;
      let s, t, langs, me, names, people, host, key = '', open = false, sel = -1, sure = false;
      const name = i => i === me ? t.you : names[i], live = i => i >= 0 && !s.out[i], turn = () => live(me) && s.phase === 'talk' && s.turn === me, mayVote = () => live(me) && s.phase === 'vote' && !s.voted[me];

      function seat(i) {
        const p = s.phase, role = s.roles[i], over = p === 'over', got = (p === 'result' || over || s.tied) && s.last ? s.last.vote.flatMap((v, j) => v === i ? [j] : []) : [], can = mayVote() && i !== me && live(i) && (!s.tied || s.tied.includes(i));
        const done = p === 'cards' && s.ready[i] || p === 'talk' && s.said[i] && live(i) || p === 'vote' && s.voted[i] || p === 'result' && s.ready[i] && live(i);
        const body = html`<div class="nm">${badge(i)}<strong>${name(i)}</strong>${people[i].on ? '' : html`<small>${t.away}</small>`}${done ? html`<em class="ok" aria-label="✓">✓</em>` : ''}</div>
          <div class="sub2">${over && role ? html`<b class="r-${role}">${t.role[role]}</b>` : s.out[i] ? html`<small>${t.out}</small>` : p === 'talk' && s.turn === i ? new Safe('<i class="wave" aria-hidden="true"><u></u><u></u><u></u><u></u></i>') : ''}${got.length ? html`<span class="got">${got.map(j => html`<i style="--p:${NEON[j]}">${j + 1}</i>`)}</span>` : ''}</div>`;
        const cls = `seat ${s.turn === i || sel === i ? 'turn' : ''} ${s.out[i] && !over ? 'out' : ''} ${i === me ? 'me' : ''} ${over && s.won && role === s.won ? 'best' : ''} ${can ? 'can' : ''}`;
        return can ? html`<button id="v${i}" class="${cls}" style="--p:${NEON[i]}" data-a="pick" data-v="${i}" aria-pressed="${sel === i}">${body}</button>` : html`<div class="${cls}" style="--p:${NEON[i]}">${body}</div>`;
      }

      const lines = l => l.map((x, i) => html`<span lang="${TAG[langs[i]]}">${x}</span>`);
      function middle() {
        const p = s.phase, head = html`<p class="phase"><b>${t.round(s.round, s.rounds)}</b></p>`, say = (big, sub, cls = '') => html`${head}<div class="lead-in"><strong class="${cls}">${big}</strong></div><p class="sub">${sub}</p>`;
        if (p === 'cards') return say(t.look, t.lookSub);
        if (p === 'talk') return say(s.turn === me ? t.turnYou : t.turn(names[s.turn]), t.say);
        if (p === 'vote') return s.tied ? say(t.revote, t.revoteSub(s.tied.map(i => i === me && s.lang === 'en' ? 'you' : name(i)))) : say(t.vote, t.voteSub);
        if (p === 'chat') return say(t.chat, t.chatSub);
        if (p === 'result') { const g = s.last.gone, left = t.votes(s.rounds - s.round); return g < 0 ? say(t.tie, t.tieSub + ' ' + left) : say(g === me ? t.goneYou : t.gone(names[g]), t.was + ' ' + left, 'bad'); }
        const who = r => s.roles.indexOf(r), line = (label, r) => who(r) < 0 ? '' : html`<li class="r-${r}"><small>${label}</small><b>${name(who(r))}</b></li>`;
        return html`<h1 class="won">${s.won ? t.won[s.won] : t.answer}</h1><ul class="answer"><li><small>${t.word}</small><b class="big-word">${lines(s.word)}</b></li>${line(t.imp, 'impostor')}${line(t.jest, 'jester')}</ul>`;
      }

      function card() {
        const c = s.card; if (!c) return '';
        if (!open) return html`<button id="i-card" class="id shut" data-a="flip" aria-expanded="false"><b>${t.tap}</b></button>`;
        // With two languages, the role and the word are in both, so nobody is left guessing.
        const [label, text] = c.word ? ['word', c.word] : c.hint ? ['hint', c.hint] : c.theme ? ['theme', langs.map(l => THEME[l][c.theme])] : ['', langs.map(l => TEXT[l].blank)];
        const each = f => [...new Set(langs.map(l => f(TEXT[l])))], long = Math.max(...text.map(x => x.length)) > 12;
        return html`<button id="i-card" class="id open r-${c.role}" data-a="flip" aria-expanded="true"><b class="role">${each(x => x.role[c.role]).join(' · ')}</b><span class="its">${label ? html`<small>${each(x => x[label]).join(' · ')}</small>` : ''}<strong class="${long ? 'long' : ''} ${text.length > 1 ? 'two' : ''}">${lines(text)}</strong></span>${each(x => x.goal[c.role]).map(x => html`<small class="goal">${x}</small>`)}<small class="hide">${t.hide}</small></button>`;
      }
      function controls() {
        const p = s.phase, wait = x => html`<p class="wait">${x}</p>`, count = l => l.filter(x => !x).length;
        if (p === 'chat') return host ? html`<div class="row"><button id="i-again" class="wide" data-a="again">${t.again}</button><button id="i-reveal" class="go wide" data-a="reveal">${sure ? t.sure : t.reveal}</button></div>` : wait(t.chatWait);
        if (p === 'talk') return turn() ? html`<button id="i-said" class="go wide" data-a="said">${t.said}</button>` : html`<div class="row lone"><p class="wait">${s.out[me] ? t.youOut : t.listen(names[s.turn])}</p>${host ? html`<button id="i-next" data-a="next">${t.next}</button>` : ''}</div>`;
        if (me < 0) return '';
        if (s.out[me]) return wait(t.youOut);
        if (p === 'cards') return s.ready[me] ? wait(t.left(count(s.ready))) : html`<button id="i-seen" class="go wide" data-a="seen" ${key.endsWith('+') ? '' : 'disabled'}>${t.seen}</button>`;
        if (p === 'vote') return s.voted[me] ? wait(t.locked + ' ' + t.left(s.voted.filter((v, i) => !v && live(i)).length)) : html`<button id="i-vote" class="go wide" data-a="vote" ${sel < 0 ? 'disabled' : ''}>${sel < 0 ? t.choose : t.lock(names[sel])}</button>`;
        return s.ready[me] ? wait(t.left(count(s.ready))) : html`<button id="i-go" class="go wide" data-a="seen">${t.go}</button>`;
      }

      const DO = {
        flip() { open = !open; if (open && s.phase === 'cards' && !key.endsWith('+')) key += '+'; }, seen() { api.send({ t: 'ready' }); if (s.phase === 'cards') open = false; }, said() { api.send({ t: 'said' }); open = false; },
        pick(v) { sel = sel === +v ? -1 : +v; }, vote() { api.send({ t: 'vote', v: sel }); sel = -1; }, next() { api.run({ t: 'next' }); }, again() { api.run({ t: 'again' }); },
        reveal() { if (sure) api.run({ t: 'reveal' }); else sure = true; }
      };
      root.onclick = e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { DO[b.dataset.a](b.dataset.v); paint(); } };
      function paint() {
        box.lang = TAG[s.lang]; box.dataset.p = s.phase; table.className = 'ring n' + s.n + (me < 0 ? ' watch' : '') + (s.n > 10 ? ' many' : ''); put(seats, ring(s.n, me, seat)); put(mid, middle());
        dock.hidden = s.phase === 'over' || me < 0 && !(host && (s.phase === 'talk' || s.phase === 'chat')); put(dock, dock.hidden ? '' : html`${card()}${controls()}`); dock.classList.toggle('hot', turn() || mayVote());
      }
      return {
        render(state, seat_, list, opts) {
          s = state; me = seat_; people = list; names = list.map(p => p.name); host = opts.host; t = TEXT[s.lang]; langs = s.langs;
          const k = s.phase + s.round + (s.tied ? 'tie' : ''); if (key.replace('+', '') !== k) { key = k; open = false; sel = -1; sure = false; } if (sel >= 0 && s.out[sel]) sel = -1; paint();
        },
        yourTurn: () => turn() || mayVote() || live(me) && s.phase === 'cards' && !s.ready[me], close() { root.onclick = null; }
      };
    }
  });
})();
