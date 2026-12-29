// The neon sign for each game, used on the front page and in the party.
const ART = (() => {
  const CY = '#00e5ff', PK = '#ff4fa3', YE = '#fcee0a', WH = '#f3f4ff';
  const sign = (body, glow) => new Safe(`<svg class="art" viewBox="0 0 120 88" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 5px ${glow})">${body}</svg>`);
  const card = (x, y, turn, c, t) => `<g transform="translate(${x} ${y}) rotate(${turn})"><rect x="-15" y="-20" width="30" height="40" rx="4" fill="#0a0a13" stroke="${c}" stroke-width="2.6"/><text y="1" dy=".35em" text-anchor="middle" font-family="Chakra Petch,sans-serif" font-weight="700" font-size="25" fill="#fff">${t}</text></g>`;
  const die = (x, y, turn, c, dots) => `<g transform="translate(${x} ${y}) rotate(${turn})"><rect x="-13" y="-13" width="26" height="26" rx="5" fill="#0a0a13" stroke="${c}" stroke-width="2.6"/>${dots.map(([a, b]) => `<circle cx="${a}" cy="${b}" r="2.7" fill="#fff"/>`).join('')}</g>`;
  return {
    chain: sign(card(27, 46, -7, CY, '7') + card(60, 41, 0, PK, '×') + card(93, 46, 7, YE, '?') + `<path d="M38 76h44" stroke="${CY}" stroke-width="2.6"/><path d="M52 76l5-4v8zM68 76l-5-4v8z" fill="${CY}"/>`, 'rgb(0 229 255/.55)'),
    liar: sign(`<path d="M34 12h34l9 43H25z" fill="#0a0a13" stroke="${PK}" stroke-width="2.8" transform="rotate(-9 50 34)"/><path d="M39 27l9 3M65 24l-8 4" stroke="${PK}" stroke-width="2.8"/><path d="M41 35v4M61 32v4" stroke="#fff" stroke-width="4"/><path d="M45 48q8-5 14-3" stroke="${PK}" stroke-width="2.6"/>` + die(82, 66, 12, CY, [[-6, -6], [6, 6], [-6, 6], [6, -6], [0, 0]]) + die(47, 71, -8, YE, [[0, 0]]), 'rgb(255 79 163/.55)'),
    duel: sign(`<g transform="rotate(-8 42 46)"><rect x="23" y="20" width="38" height="50" rx="5" fill="#050508" stroke="#b59bff" stroke-width="2.8"/><text x="42" y="46" dy=".35em" text-anchor="middle" font-family="Chakra Petch,sans-serif" font-weight="700" font-size="32" fill="${WH}">8</text></g><g transform="rotate(8 78 46)"><rect x="59" y="20" width="38" height="50" rx="5" fill="${WH}" stroke="#fff" stroke-width="2.8"/><text x="78" y="46" dy=".35em" text-anchor="middle" font-family="Chakra Petch,sans-serif" font-weight="700" font-size="32" fill="#07070b">?</text></g>`, 'rgb(214 205 255/.6)')
  };
})();
