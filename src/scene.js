// The night street behind the front page, drawn once as SVG.
const scene = () => {
  let seed = 7; const r = (a, b) => { seed = seed * 16807 % 2147483647; return a + (b - a) * seed / 2147483647; };
  const CY = '#00e5ff', PK = '#ff2e97', YE = '#fcee0a', GR = '#39ff88'; let o = '';
  const row = (base, lo, hi, fill, lit, win) => {
    for (let x = -20; x < 1220;) {
      const w = r(60, 130), h = r(lo, hi), y = base - h; o += `<path fill="${fill}" d="M${x} ${base}V${y}h${w * .3}v${-r(0, 26)}h${w * .4}v${r(10, 26)}h${w * .3}V${base}z"/>`;
      if (r(0, 1) > .5) o += `<path stroke="${fill}" stroke-width="3" d="M${x + w / 2} ${y}v-60"/><circle cx="${x + w / 2}" cy="${y - 60}" r="2.5" fill="${PK}"/>`;
      for (let wy = y + 22; wy < base - 20; wy += 16) for (let wx = x + 9; wx < x + w - 12; wx += 14) if (r(0, 1) < lit) o += `<rect x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="7" height="8" fill="${win[Math.floor(r(0, win.length))]}" opacity="${r(.35, .9).toFixed(2)}"/>`;
      x += w + r(-6, 10);
    }
  };
  row(640, 260, 480, '#12121f', .1, ['#3d4a75', '#51406f']); row(660, 150, 360, '#0c0c16', .16, [CY, '#5a6cff', '#ffb3dc', YE]);
  const glow = (x, y, s, c) => `<circle cx="${x}" cy="${y}" r="${s}" fill="url(#g${c.slice(1)})"/>`;
  // Light from the game signs, which hang in front of this picture.
  o += glow(330, 330, 230, CY) + glow(600, 330, 230, PK) + glow(870, 330, 230, YE);
  // Wet road with their light reflected in it.
  o += '<rect y="655" width="1200" height="245" fill="#08080f"/>';
  [[364, PK], [482, CY], [600, YE], [718, CY], [836, PK], [166, GR], [1036, GR]].forEach(([x, c]) => { for (let k = 0; k < 7; k++) o += `<rect x="${(x - 40 + r(-14, 14)).toFixed(0)}" y="${668 + k * 26}" width="${(84 - k * 6 + r(-14, 14)).toFixed(0)}" height="${(5 + k * .8).toFixed(1)}" rx="3" fill="${c}" opacity="${(.5 - k * .062).toFixed(2)}"/>`; });
  let rain = ''; for (let i = 0; i < 90; i++) { const x = r(0, 1240), y = r(0, 860); rain += `M${x.toFixed(0)} ${y.toFixed(0)}l-7 34`; }
  const defs = [CY, PK, YE, GR].map(c => `<radialGradient id="g${c.slice(1)}"><stop stop-color="${c}" stop-opacity=".42"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('');
  return `<svg viewBox="0 0 1200 900" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><defs>${defs}<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#050508"/><stop offset=".75" stop-color="#1b1030"/></linearGradient></defs><rect width="1200" height="900" fill="url(#sky)"/>${o}<path d="${rain}" stroke="#a9c8ff" stroke-opacity=".16" stroke-width="1.5"/></svg>`;
};
