// Small helpers shared by the site and its games.
const GAMES = [];
const $ = id => document.getElementById(id);
class Safe { constructor(s) { this.s = s; } }
const esc = v => v instanceof Safe ? v.s : Array.isArray(v) ? v.map(esc).join('') : v === false || v == null ? '' : String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// html`...` escapes everything put into it, except other html`...` pieces.
const html = (parts, ...vals) => new Safe(parts.reduce((out, p, i) => out + p + (i < vals.length ? esc(vals[i]) : ''), ''));
// Redraw only when something changed, and keep the keyboard focus.
function put(el, safe) {
  const s = esc(safe); if (el.drawn === s) return;
  const f = el.contains(document.activeElement) && document.activeElement.id; el.innerHTML = s; el.drawn = s; if (f) $(f)?.focus();
}
