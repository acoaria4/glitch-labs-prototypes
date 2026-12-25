// Every view of the table. A scene is plain numbers, so any two can be blended.
import { basis } from './engine.js';

const { sin, cos, tan, PI, max, min } = Math;
const merge = (a, b) => {
  const out = { ...a };
  for (const k in b) out[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? merge(a[k] || {}, b[k]) : b[k];
  return out;
};
export function mix(a, b, t) {
  if (a == null || b == null) return t < .5 ? a : b;
  if (typeof a === 'number') return a + (b - a) * t;
  if (Array.isArray(a)) return a.map((v, i) => mix(v, b[i], t));
  if (a && typeof a === 'object') { const o = {}; for (const k in a) o[k] = !(k in b) ? a[k] : k === 'lampPower' ? (a[k] + 1) ** (1 - t) * (b[k] + 1) ** t - 1 : mix(a[k], b[k], t); return o; } // light is blended by ratio, so a lamp that travels never flares
  return t < .5 ? a : b;
}
const camera = (at, dist, pitch, fov = 32) => ({ eye: [at[0], at[1] + dist * sin(pitch), at[2] + dist * cos(pitch)], target: at, fov });

export function toScreen(s, p, aspect) { // world point to viewport fractions
  const [r, u, f] = basis(s.eye, s.target), d = p.map((v, i) => v - s.eye[i]), dot = a => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
  const k = 1 / tan(s.fov * PI / 360) / dot(f);
  return [((dot(r) * k + s.shift[0]) / aspect + 1) / 2, (1 - dot(u) * k - s.shift[1]) / 2];
}
export function rayAt(s, u, v, aspect, height = 0) { // viewport fraction to a point on a level plane
  const [r, up, f] = basis(s.eye, s.target), x = (2 * u - 1) * aspect - s.shift[0], y = 1 - 2 * v - s.shift[1], z = 1 / tan(s.fov * PI / 360);
  const d = [0, 1, 2].map(i => r[i] * x + up[i] * y + f[i] * z);
  if (d[1] > -.01) d[1] = -.01;
  const t = (height - s.eye[1]) / d[1];
  return s.eye.map((v, i) => v + d[i] * t);
}
// Lay a heading on the table so that it lands at a chosen place on screen.
// Lines on the table that run straight up the screen all meet at one spot: where the
// camera's own upright, followed down, reaches the table.
export const footOf = s => [s.eye[0], s.eye[2] + s.eye[1] * (s.eye[1] - s.target[1]) / max(.2, s.eye[2] - s.target[2])];
export function placeText(s, title, cast, aspect) {
  const a = rayAt(s, title.x, title.y, aspect), b = rayAt(s, title.x + title.w, title.y, aspect), half = (b[0] - a[0]) / 2;
  // Seen at a slant, letters look squat. Cast them a little long, as road markings are.
  const slant = (s.eye[1] - s.target[1]) / Math.hypot(...s.eye.map((v, i) => v - s.target[i])), deep = half * cast.h / cast.w * min(1.75, .88 / slant);
  const x = a[0] + half, [fx, fz] = footOf(s), far = (a[2] - deep * 2 - fz) / (a[2] - fz), spread = v => fx + (v - fx) * far;
  const left = min(a[0], spread(a[0])), right = max(a[0] + half * 2, spread(a[0] + half * 2));
  return { rect: [x, a[2] - deep, half, deep], foot: [fx, fz, a[2]], bound: [(left + right) / 2, a[2] - deep, (right - left) / 2, deep] };
}

// Stand an icon on the table so it shows at a chosen place on screen: x is its middle and y its foot.
function stand(s, aspect, { x, y, w, turn = 0 }) {
  const at = rayAt(s, x, y, aspect), size = (rayAt(s, x + w / 2, y, aspect)[0] - rayAt(s, x - w / 2, y, aspect)[0]) / 2;
  return tile(at[0], at[2], size, Math.atan2(s.eye[0] - at[0], s.eye[2] - at[2]) * .85 + turn);
}
const tile = (x, z, size, yaw = 0) => ({ pos: [x, size, z], size, yaw, tip: 0 });
const sunk = t => ({ ...t, pos: [t.pos[0], -t.size * 1.6, t.pos[2]] });

const BRASS = [1, .60, .27], COPPER = [.86, .34, .10], GOLD = [1, .58, .10], SILVER = [.56, .555, .54];
const AWAY = 17, HALO = [[.80, .37, .12], [.78, .49, .24], [1, .02, .30]];

// room: how much of a phone's screen each closing section leaves free above its heading. The object is sized and placed to sit there.
export function compose(aspect, height, room = {}) {
  const small = height < 640, narrow = Math.min(1, .56 / aspect); // small phones, and titles held to a phone's proportion on tablets
  const tall = aspect < .82, short = !tall && aspect > 1.95, pick = (wide, narrow) => tall ? narrow : wide;
  // The studio is black leather by a window. Everything the chapters need stands on it; the opening shows only the three icons.
  const leather = { ground: [.0185, .0183, .0185], ambient: [.13, .131, .138], sky: [.17, .17, .18], grain: .62, gloss: 1, mark: [1, 1.55, 2.3] };
  const X = pick([-3.45, 0, 3.45], [-.95, .98, -.98]), Z = pick([-.1, -.3, 0], [-2.35, -.25, 1.85]);
  const base = {
    ...camera(pick([.1, .15, .95], [0, .1, .55]), pick(max(12, 19.6 / aspect), max(16.4, 7.8 / aspect)), pick(.66, .90)), shift: pick([0, 0], [0, small ? .16 : .12]),
    ...leather, lamp: pick([1.35, 2.7, 2.9], [.55, 2.8, 2.5]), lampColor: [1, .90, .77], lampPower: pick(46, 34), lampSize: .10, lampGlow: .30,
    reach: pick([-5.4, 5.4, -3.6, 4.4], [-2.6, 2.6, -5, 5]), follow: 1, orbit: 0, exposure: 1, bloom: .5,
    coin: { pos: [X[0] - pick(.55, 0), .92, Z[0]], yaw: pick(.62, .7), tip: PI / 2, r: .92, h: .075, gap: 0, tint: BRASS, mirror: 3.2 },
    moon: { pos: [X[1] - pick(.6, 0), 1.05, Z[1]], r: .9, phase: 2.4, sun: 0, glow: 0 },
    prism: { pos: [X[2] - pick(.45, 0), 0, Z[2]], a: .36, h: 1.7, turn: 0, gain: pick(26, 13), lock: 0, side: 1 },
    tiles: tall
      ? [tile(.78, Z[0] - .9, .46, -.12), tile(-.88, Z[1] - .95, .44, .12), tile(.80, Z[2] - .75, .42, -.12), tile(-14, 0, .9, .3)]
      : [tile(X[0] + .85, .55, .56, .12), tile(X[1] + .85, .5, .56, -.02), tile(X[2] + .72, .6, .56, -.22), tile(-14, .2, .95, -.25)],
    book: { pos: [X[0] + pick(.4, .9), -1.4, Z[0] - 8], yaw: pick(.27, .22) },
    slit: [.16, 0], text: { rect: [0, 3, 3, 1], h: .034, foot: [0, 9, 0], bound: [0, 3, 3, 1], color: SILVER, metal: .5, dotColor: [1, .72, .38] }, dial: [1.75, 0, 0, 0],
  };
  { const at = pick([.615, .60], [.62, .60]), p = rayAt(base, at[0], at[1], aspect, 2.4); base.lamp = [p[0], 2.4, p[2]]; } // the light opens on clear leather, where the whole mark shows
  const put = (o, title, icon) => { // icon: which tile stands in this view, and where on screen
    const s = { ...merge(base, o), title };
    if (!o.tiles) s.tiles = base.tiles.map((t, i) => icon && icon.i === i ? stand(s, aspect, icon) : sunk(t));
    return s;
  };
  const offL = i => [-AWAY, i, -2], offR = i => [AWAY, i, -2];
  const hero = pick({ x: .065, y: short ? .56 : .605, w: min(.44, .62 / aspect + .06) }, { x: .055, y: small ? .53 : .575, w: .80 * narrow });
  const beside = i => pick({ i, x: .065 + .052 * min(1, 1.6 / aspect), y: hero.y - .29 * hero.w * aspect, w: .092 * min(1, 1.6 / aspect), turn: .16 }, { i, x: .055 + .088 * narrow, y: hero.y - .25 * min(aspect, .56), w: .17 * narrow, turn: .14 });
  const sideways = pick([aspect * .40, .06], [0, .44]);
  const [cx, , cz] = base.coin.pos, [mx, , mz] = base.moon.pos, [px, , pz] = base.prism.pos;
  const plain = { gloss: 0 };

  // Expenses: its own icon, grown into a ledger. Black leather and gold on dark espresso, in late sun.
  const [bx, , bz] = base.book.pos, turn = base.book.yaw, mark = [-.017, -.12], [ix, iz] = [bx + mark[0] * cos(turn) + mark[1] * sin(turn), bz - mark[0] * sin(turn) + mark[1] * cos(turn)], ledger = { book: { pos: [bx, 0, bz] } };
  // The chosen icon lies inside the cover, its mark directly under the ledger's own.
  const espresso = { ground: [.034, .0205, .0128], ambient: [.150, .118, .096], sky: [.20, .165, .135], grain: .9, gloss: 1, mark: [0, 1.75, 2.7], lampColor: [1, .80, .57], lampSize: .42, lampGlow: 0, bloom: .16, moon: { pos: offR(1.05) }, prism: { pos: offR(0), gain: 0 }, tiles: base.tiles.map((t, i) => i ? sunk(t) : { pos: [ix, .25, iz], size: 1.086, yaw: turn, tip: PI / 2 }) };
  const ledgerHero = put({ ...espresso, ...ledger, ...camera([bx, .3, bz], pick(6.9, 10.6), pick(.98, 1.04)), shift: pick([aspect * .43, .20], [.10, .47]), lamp: [bx + 4.4, 4.3, bz - 3.6], lampPower: 150, reach: [bx - 4, bx + 6, bz - 6, bz + 4], follow: .45 }, null);
  const flat = { pos: [cx, .076, cz], tip: 0, yaw: 0, mirror: 0 }, dim = { sky: [.062, .050, .040], ambient: [.135, .106, .086] };
  const coinDown = put({ ...espresso, ...dim, ...ledger, ...camera([cx, 0, cz], pick(8.4, 10.6), pick(1.06, 1.12)), shift: sideways, lamp: [cx + 3.4, 3.8, cz - 3.0], lampPower: 66, reach: [cx - 4, cx + 5, cz - 5, cz + 3], follow: .5, coin: flat }, null);
  const coinCut = put({ ...espresso, ...dim, ...ledger, ...camera([cx, 0, cz], pick(8.6, 13.2), pick(1.16, 1.2)), shift: sideways, lamp: [cx + 3.0, 3.6, cz - 3.0], lampPower: 62, reach: [cx - 4, cx + 5, cz - 5, cz + 3], follow: .5, coin: { ...flat, gap: .17 } }, null);
  const above = (id, far, size, drop) => { const top = 76 / height, free = Math.max(.11, (room[id] || .4) - top - .015); return [far * Math.max(1, size / free), 1 - 2 * (top + free / 2 + drop)]; };
  const coinFar = above('expenses', 12.4, .25, 0), moonFar = above('aura', 16.5, .215, .025), prismFar = above('lumen', 16, .23, .02);
  const coinEnd = put({ ...espresso, ...dim, ...ledger, ...camera([cx, 0, cz], pick(9.6, coinFar[0]), 1.0), shift: pick([aspect * .60, .24], [.12, coinFar[1]]), lamp: [cx + 3.4, 4.4, cz - 3.6], lampPower: 84, reach: [cx - 4, cx + 5, cz - 5, cz + 3], follow: .3, coin: flat }, null);

  // AURA: bronze after dark. The Moon is the only light, so the studio's lamp is out.
  const night = { ...plain, lampPower: 0, lampGlow: 0, follow: 0, mark: [0, 1.75, 2.7], grain: 1, text: { h: .06, color: [.94, .89, .80], metal: .12, dotColor: COPPER }, ground: [.165, .092, .054], ambient: [.060, .044, .037], sky: [.030, .020, .014], coin: { pos: offL(.92) }, prism: { pos: offR(0) } };
  const moonAt = [mx, 1.2, mz];
  const moonHero = put({ ...night, ...camera([mx, .92, mz], pick(6.5, 10.8), pick(.54, .60)), shift: pick(sideways, [0, .36]), moon: { pos: moonAt, r: .95, sun: 1, glow: 1 } }, { ...hero, w: hero.w * pick(.80, .74) }, beside(1));
  const moonDial = put({ ...night, ...camera([mx, .55, mz], pick(7.9, 13), pick(.62, .74)), shift: pick([aspect * .36, .05], [0, small ? .50 : .40]), moon: { pos: moonAt, r: .95, sun: 1, glow: 1 }, dial: [pick(1.85, 1.42), 1, 0, 0] }, { ...hero, y: hero.y - pick(.05, 0), w: hero.w * pick(.94, 1) });
  const moonEnd = put({ ...night, ...camera([mx, .9, mz], pick(9.8, moonFar[0]), .5), shift: pick([aspect * .58, .34], [.22, moonFar[1]]), moon: { pos: moonAt, r: .95, sun: 1, glow: .55 } }, null);

  // Lumen: a dark stage, so the only colour is the light itself. A thin white beam meets cut glass and leaves as a spectrum.
  const from = pick([-6.2, 2.1, -1.5], [3.65, 1.75, -1.0]), beam = [px + from[0], from[1], pz + from[2]]; // it comes in behind the words, and the colours leave away from them
  const stage = { ...plain, ground: [.024, .0125, .020], ambient: [.150, .112, .138], sky: [.20, .150, .185], lampPower: pick(62, 26), lampColor: [1, .97, .94], lampSize: .10, mark: [0, 1.75, 2.7], grain: .7, lamp: beam, follow: 0, orbit: 1, lampGlow: 0, bloom: .34, slit: [.075, 1], coin: { pos: offL(.92) }, moon: { pos: offR(1.05) }, prism: { a: .47, h: 1.15, gain: 46, lock: 1 } };
  const prismHero = put({ ...stage, ...camera([px, .35, pz], pick(7.0, 10.4), pick(.74, .86)), shift: pick([aspect * .30, .10], [.02, .46]), lamp: [beam[0], beam[1], beam[2] - pick(short ? 2.7 : 1.5, 0)] }, null, pick(beside(2), { i: 2, x: .055 + .105 * narrow, y: .535, w: .21 * narrow, turn: .14 }));
  const prismAsk = put({ ...stage, ...camera([px, 0, pz], pick(7.6, 13), pick(1.16, 1.22)), shift: pick([aspect * .22, .16], [.17, .36]) }, null);
  const prismEnd = put({ ...stage, ...camera([px, 0, pz], pick(9.6, prismFar[0]), 1.0), shift: pick([aspect * .60, .27], [.1, prismFar[1]]), lampPower: pick(4, 1.6) }, null); // turned down, so the words below stay easy to read

  // The studio's own story glides along the home table, from its icon to each of the three.
  const visit = (x, z, o = {}, title = {}) => {
    const s = put({ ...camera([x, .62, z], pick(8.6, 15.4), pick(.52, .58)), shift: pick([aspect * .46, .04], [0, .40]), lamp: [x - 1.5, 2.6, z + 3.0], reach: [x - 4.5, x + 3, z - 2.5, z + 4], lampGlow: 0, bloom: .2, mark: [pick(.9, .7), 1.4, 2.3], tiles: base.tiles, ...o }, { ...hero, y: hero.y - pick(.02, 0), w: hero.w * pick(1.02, 1), ...title });
    const at = pick([.47, .69], [.62, .74]), p = rayAt(s, at[0], at[1], aspect, 2.3); if (!o.lamp) s.lamp = [p[0], 2.3, p[2]]; // clear of the words
    return s;
  };
  const T = base.tiles.map(t => t.pos);
  const studio = [
    visit(T[3][0], T[3][2], { mark: [pick(1.2, .7), 1.6, 2.6], moon: { pos: [mx, 1.05, mz] } }, { w: hero.w * pick(.92, .92), y: hero.y + pick(.03, 0) }),
    ...[0, 1, 2].map(i => { // the neighbours step aside
      const away = (at, j) => j > 2 || j === i ? at : pick([at[0] + Math.sign(j - i) * 5, at[1], at[2]], [at[0], at[1], at[2] + Math.sign(j - i) * 13]);
      return visit(pick((X[i] + T[i][0]) / 2 - .1, 0), pick(.1, Z[i]), { coin: { pos: away(base.coin.pos, 0) }, moon: { pos: away(base.moon.pos, 1) }, prism: { pos: away(base.prism.pos, 2) }, tiles: base.tiles.map((t, j) => ({ ...t, pos: away(t.pos, j) })) });
    }),
    { ...visit(T[3][0], T[3][2], { ...camera([T[3][0], .6, T[3][2]], pick(10, 15), .62), shift: pick([aspect * .70, .36], [.1, 1.5]), lampGlow: 0, lampPower: pick(22, 10), gloss: pick(1, .74), mark: [0, 1.5, 2.2] }), title: null },
  ];
  // The opening: three icons pressed into draped satin, set down by hand rather than lined up. Their objects stay out of sight until one is chosen.
  // On a phone they step down the page, each with its name beside it.
  const size = pick(.71, .66), step = min(.46 * 1.45, aspect) / .46, laid = (x, z, yaw, i) => ({ pos: [x, size * .10, z], size, yaw, tip: PI / 2, halo: HALO[i], shine: 0 });
  const places = pick([laid(-2.5, .10, .15, 0), laid(0, -.13, -.07, 1), laid(2.5, .06, .12, 2)], [laid(-1.02 * step, -1.72, .13, 0), laid(1.02 * step, 0, -.08, 1), laid(-1.02 * step, 1.72, .10, 2)]);
  const home = put({
    ...camera([0, 0, 0], pick(max(short ? 9 : 9.6, 6.42 / (.5735 * aspect * .72)), max(14.1, 3.72 / (.5735 * aspect))) * 2.33, 1.27, 14), shift: [0, pick(short ? .06 : .10, -.02)], sky: [.172, .170, .172], ambient: [.140, .137, .136],
    lamp: [-12, 9.6, -8.6], lampPower: 700, lampColor: [1, .95, .89], lampSize: 1.7, lampGlow: 0, mark: [0, 1.5, 2.3], reach: [-6, 6, -5, 5], follow: .16,
    coin: { pos: offL(.92), mirror: 0 }, moon: { pos: offR(1.05) }, prism: { pos: offR(0), gain: 0 }, tiles: [...places, sunk(base.tiles[3])],
  }, null);
  { // spread the cloth to fill the view; on a phone it hangs lengthwise
    const a = rayAt(home, 0, .5, aspect), b = rayAt(home, 1, .5, aspect), c = rayAt(home, .5, 0, aspect), d = rayAt(home, .5, 1, aspect), w = b[0] - a[0], h = d[2] - c[2], ratio = 1672 / 941;
    const long = (tall ? max(h, w * ratio) : max(w, h * ratio)) * 1.04, u = 1 / long, v = ratio / long, at = [0, (c[2] + d[2]) / 2];
    for (const s of [home, ledgerHero, coinDown, coinCut, coinEnd, moonHero, moonDial, moonEnd, prismHero, prismAsk, prismEnd, ...studio]) s.silk = { at, turn: tall ? [0, -v, u, 0] : [u, 0, 0, v], on: s === home ? 1 : 0 };
  }
  return {
    tall, home,
    expenses: [ledgerHero, coinDown, coinCut, coinEnd], aura: [moonHero, moonDial, moonEnd], lumen: [prismHero, prismAsk, prismEnd], studio,
  };
}
