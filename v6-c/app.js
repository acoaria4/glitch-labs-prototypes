import { createEngine, castText, facing, traceBeams } from './engine.js';
import { compose, mix, placeText, rayAt, toScreen } from './scenes.js';
import { elongation, lunarDay } from './moon.js';

const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const root = document.documentElement, body = document.body, canvas = $('#table');
const calm = matchMedia('(prefers-reduced-motion: reduce)'), coarse = matchMedia('(pointer: coarse)');
const { PI, min, max, abs, exp, hypot, round } = Math, TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const turnTo = (a, b, period) => a + ((b - a) % period + period * 1.5) % period - period / 2; // nearest equivalent angle

// How far each story scrolls (in screens), when the camera moves, and when each panel shows.
const plans = {
  expenses: { length: 2.3, moves: [[.2, 1], [1.45, 2.15], [2.3, 3.1]], panels: [[-1, .32], [.8, 1.62], [2.0, 2.42]] },
  aura: { length: 3.3, moves: [[.2, 1], [3.3, 4.1]], panels: [[-1, .32], [.8, 3.42]], scrub: [1.1, 3.1] },
  lumen: { length: 1.35, moves: [[.2, 1], [1.35, 2.15]], panels: [[-1, .32], [.8, 1.47]] },
  studio: { length: 3.75, moves: [[.2, 1], [1.5, 2.3], [2.75, 3.55], [3.75, 4.55]], panels: [[-1, .32], [.8, 1.65], [2.1, 2.9], [3.35, 3.87]] },
};
const titles = { home: 'gLitCh Labs · Small by choice. Thoughtful by nature.', expenses: 'Expenses · gLitCh Labs', aura: 'AURA · gLitCh Labs', lumen: 'Lumen · gLitCh Labs', studio: 'The studio · gLitCh Labs' };
// Each app speaks in its own lettering, and its full stop has its own metal.
const type = {
  aura: { family: 'Cormorant Garamond', weight: 500, track: -.025, leading: .86 },
};
const words = {
  aura0: ['AURA.'], aura1: ['Thirty', 'lunar days'],
};
const casts = new Map(), cast = key => { if (!casts.has(key)) casts.set(key, castText(words[key], { ...type[key.replace(/([A-Z]|\d).*$/, '')], dot: /^(expenses|aura|lumen)0$/.test(key) })); return casts.get(key); };
const routes = Object.keys(titles), app = { route: 'home', shares: 3, answer: null };
const read = () => { const r = location.hash.slice(1); return routes.includes(r) ? r : 'home'; };

root.classList.add('booting');
const menu = $('#menu'); $('#open-menu').addEventListener('click', () => menu.showModal()); $('#close-menu').addEventListener('click', () => menu.close());
menu.addEventListener('click', event => { if (event.target.closest('a')) menu.close(); });
start().catch(error => { console.error(error); plain(); });
function plain() { // no live table: show the whole page as a document
  app.plain = true; $$('.panel').forEach(p => { p.inert = false; }); root.classList.remove('booting', 'live'); $$('[data-route][hidden]', $('main')).forEach(s => { s.hidden = false; }); body.dataset.route = 'home'; }

const between = (a, b) => a === b || a === 'home' ? b : b === 'home' ? a : 'all'; // which of the engine's programs a journey needs
async function start() {
  const [moon, icons, satin] = ['moon', 'icons', 'satin'].map(name => Object.assign(new Image(), { src: `assets/${name}.webp` }));
  const stalled = new Promise((_, no) => setTimeout(no, 15000, new Error('The table took too long to load')));
  await Promise.race([stalled, Promise.all([moon.decode(), icons.decode(), satin.decode(), ...['400 99px "DM Sans"', '500 16px "DM Sans"', '600 99px Manrope', '500 99px "Cormorant Garamond"', 'italic 500 99px "Cormorant Garamond"', '500 99px Outfit'].map(face => document.fonts.load(face, 'gLitCh ₹1'))])]);
  const engine = await createEngine(canvas, { moon, icons, satin, onLost: plain, place: read() });
  if (!engine) return plain();
  if (words[read() + '0']) cast(read() + '0');
  const tonight = elongation(), now = lunarDay(tonight);
  const note = $('.tonight'); $('span', note).textContent = `${now.phase.toLowerCase()}, ${now.lit}% of the disc`; note.hidden = false;

  let W = 0, H = 0, aspect = 1, scenes, cur, flight = null, last = performance.now(), began = last, scale = 0, slow = [], idle = 0, drawn = 0;
  let pointer = null, parked = null, lamp = [0, 3, 0], phase = 0, turn = 0, hover = -1, lifts = [0, 0, 0], gap = 1, sharesShown = app.shares, cutting = null, settled = [], look = [0, 0], sought = null, warmed = false;
  const text = { key: null, h: 0, v: 0, foot: [0, 9, 0], bound: [0, 0, 1, 1], rect: [0, 0, 1, 1], color: [1, 1, 1], metal: 0, dot: [9, 9, 9, 9], dotColor: [1, 1, 1] };

  function layout() {
    const w = root.clientWidth, h = canvas.clientHeight || innerHeight;
    if (w === W && h === H) return;
    W = w; H = h; aspect = W / H; scenes = compose(aspect, H, spare()); root.classList.toggle('tall', scenes.tall); text.key && (text.key = '');
    scale = scale ? min(scale, sharpness()) : sharpness(); engine.resize(W, H, scale);
    for (const [id, plan] of Object.entries(plans)) {
      const article = document.getElementById(id); article.style.setProperty('--length', plan.length);
      $$('.panel', article).forEach((p, i) => { const t = scenes[id][i].title, flat = id === 'studio' ? (scenes.tall ? .43 : .36) : id === 'expenses' ? (scenes.tall ? [.56, .50, .50] : [.45, .33, .36])[i] : id === 'lumen' ? (scenes.tall ? [.56, .52] : [.47, .36])[i] : 0; p.style.setProperty('--x', (t ? t.x * W : W * (scenes.tall ? .055 : .065)) + 'px'); p.style.setProperty('--y', flat ? H * flat + 'px' : t.y * H + max(12, H * .026) + 'px'); });
    }
  }
  function spare() { // the space each closing section leaves for its object; where there is hardly any, the section gets a plain ground instead
    const room = {};
    if (root.classList.contains('live')) for (const id of Object.keys(plans)) {
      const article = document.getElementById(id), more = $('.more', article), was = article.hidden; article.hidden = false;
      const tall = aspect < .82, top = $(tall ? 'h3' : 'dl', more).offsetTop / H; room[id] = top; more.classList.toggle('tight', top < (tall ? .22 : .42) || !tall && H < 480); article.hidden = was;
    }
    return room;
  }
  const sharpness = () => min(max(devicePixelRatio || 1, 1.35), 1.6, Math.sqrt(3.4e6 / (W * H)));
  const progress = () => app.route === 'home' ? 0 : scrollY / H;

  // The scene the current route and scroll position ask for.
  function wanted(p) {
    if (app.route === 'home') return scenes.home;
    const list = scenes[app.route], { moves } = plans[app.route]; let s = list[0];
    moves.forEach(([a, b], i) => { if (p > a) s = calm.matches ? (p > (a + b) / 2 ? list[i + 1] : s) : mix(s, list[i + 1], smooth(a, b, p)); });
    return s;
  }
  const beatAt = p => plans[app.route]?.panels.findIndex(([a, b]) => p >= a && p < b) ?? -1;
  function heading(p) {
    if (['home', 'studio', 'expenses', 'lumen'].includes(app.route)) return null; // these are set in type, not cast
    if (p > plans[app.route].length + .15) return null;
    const { moves } = plans[app.route]; let i = 0; moves.forEach(([a, b], k) => { if (p > a + (b - a) * .45 && scenes[app.route][k + 1].title) i = k + 1; });
    return app.route + i;
  }
  const sceneOf = key => scenes[key.slice(0, -1)][+key.at(-1)];

  function lunar(p) { // elongation in degrees, following the scroll
    if (sought && abs(scrollY - sought[1]) < 1) return sought[0]; // a day chosen on the slider is exact, whatever a pixel of scrolling is worth
    const [a, b] = plans.aura.scrub, start = tonight > 180 ? tonight - 360 : tonight;
    if (p < a) return start * (1 - smooth(.2, a, p));
    if (p <= b) return (p - a) / (b - a) * 360;
    return 360 + 128 * smooth(plans.aura.length, plans.aura.length + .8, p);
  }

  function step(time) {
    if (app.plain) return;
    requestAnimationFrame(step);
    const gapMs = time - last; last = time; if (document.hidden) return;
    const dt = clamp(gapMs / 1000, 0, .05), p = progress(), ease = rate => calm.matches ? 1 : 1 - exp(-dt * rate);
    let goal = wanted(p);
    const alive = !calm.matches && (app.route === 'home' || app.route === 'lumen' && p < .9); // the satin and the beam never quite hold still

    // ---- light
    const base = goal.lamp, limit = goal.reach; let to = [...base];
    if (pointer && goal.follow) {
      const at = rayAt(cur || goal, pointer[0], pointer[1], aspect, base[1]);
      to = mix(base, [clamp(at[0], limit[0], limit[1]), base[1], clamp(at[2], limit[2], limit[3])], goal.follow);
    } else if (app.route === 'home') { // the daylight comes in once as the page opens
      if (!calm.matches && !pointer) to[0] -= 9 * (1 - smooth(0, 3, (time - began) / 1000));
    }
    if (app.route === 'home') { if (!calm.matches) { const k = time / 1000; to[0] += 1.1 * Math.sin(k * .21); to[2] += 1.3 * Math.sin(k * .16 + 1); } } // the lamp drifts a little, and every shadow swings the other way
    else if (!pointer && goal.follow && !calm.matches && time - began < 24000) {
      const k = (time - began) / 1000; to = [base[0] + (scenes.tall ? .16 : .5) * (1 - Math.cos(k * .42)), base[1], base[2] + Math.sin(k * .33) * .45];
    }
    if (goal.orbit) { // the optics bench: the pointer swings the beam a little
      const c = goal.prism.pos, dx = base[0] - c[0], dz = base[2] - c[2], a = Math.atan2(dz, dx) + ((pointer ? (pointer[0] - .5) * -.10 : 0) + (alive ? Math.sin(time * .00042) * .03 : 0)) * goal.orbit, r = hypot(dx, dz);
      to = mix(to, [c[0] + Math.cos(a) * r, base[1], c[2] + Math.sin(a) * r], goal.orbit);
    }

    { // keep the lamp from passing through the glass
      const c = goal.prism.pos, dx = to[0] - c[0], dz = to[2] - c[2], r = hypot(dx, dz) || 1; if (r < 1.55) { to[0] = c[0] + dx / r * 1.55; to[2] = c[2] + dz / r * 1.55; }
    }
    // ---- camera and objects
    if (!cur) { cur = structuredClone({ ...goal, title: null }); lamp = [...to]; }
    let travelling = false, along = 1;
    if (flight) {
      const t = clamp((time - flight.at) / flight.time), e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      cur = mix(flight.from, goal, e); travelling = true; along = e; flight.lamp ??= [...lamp];
      cur.tiles = cur.tiles.map((t, i) => { // an icon that isn't making the journey stays lying where it is and slips away with the cloth, rather than sinking through the table
        const a = flight.from.tiles[i], b = goal.tiles[i], keep = a.pos[1] > 0 && b.pos[1] < 0 ? [a, 1 - smooth(.22, .42, e)] : a.pos[1] < 0 && b.pos[1] > 0 ? [b, smooth(.56, .80, e)] : null;
        return keep ? { ...keep[0], pos: [keep[0].pos[0], keep[0].pos[1] * keep[1], keep[0].pos[2]], size: keep[0].size * keep[1] } : t;
      });
      if (flight.object === 'book') { // the ledger comes up first; then the icon lands on its cover and settles into the leather
        const f = flight.from.tiles[0], g = goal.tiles[0], a = smooth(0, .66, e), up = mix(flight.from.book.pos[1], 0, smooth(0, .22, e)); cur.book.pos[1] = up;
        cur.tiles[0] = flight.home ? { ...cur.tiles[0], pos: [mix(f.pos[0], g.pos[0], a), mix(mix(f.pos[1], 1, smooth(0, .3, e)), g.pos[1], smooth(.60, .93, e)), mix(f.pos[2], g.pos[2], a)], size: mix(f.size, g.size, a), yaw: mix(f.yaw, g.yaw, a) } : { ...g, pos: [g.pos[0], up + g.pos[1], g.pos[2]] };
      }
      { const a = flight.from.silk.on, b = goal.silk.on; cur.silk = { ...goal.silk, on: mix(a, b, a > b ? smooth(.06, .42, e) : smooth(.5, .9, e)) }; } // the cloth is gone before the next table is lit
      const bell = Math.sin(PI * e) ** 2 * flight.dive, o = flight.object === 'book' && flight.home ? cur.tiles[0].pos : goal[flight.object]?.pos || [0, 0, 0];
      const heart = [o[0], (flight.object === 'moon' ? o[1] : .85), o[2]], aim = Math.sin(PI * e) ** 2 * (flight.dive > .3 ? 1 : .3);
      cur.eye = cur.eye.map((v, i) => v + (heart[i] - v) * bell); cur.target = cur.target.map((v, i) => v + (heart[i] - v) * aim); cur.shift = cur.shift.map(v => v * (1 - aim));
      lamp = mix(flight.lamp, to, along); // light and camera travel together, and its strength always suits its distance
      const far = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
      cur.lampPower = mix(flight.from.lampPower / far(flight.lamp, flight.from.target), goal.lampPower / far(to, goal.target), e) * far(lamp, cur.target);
      if (t >= 1) flight = null;
    } else cur = mix(cur, goal, ease(9));
    { // three equals, until one is reached for
      const chosen = app.route === 'home' ? hover : -1; // while a page is being readied, its icon waits in the air
      lifts = lifts.map((v, i) => v + ((chosen === i ? 1 : 0) - v) * ease(4.5)); objects.forEach((el, i) => el.classList.toggle('on', i === chosen));
    }
    if (!travelling) { const k = ease(6.5); lamp = lamp.map((v, i) => v + (to[i] - v) * k); }
    // Bringing the lamp nearer never makes it brighter: a hand would turn it down.
    const reachOf = (l, at) => (l[0] - at[0]) ** 2 + (l[1] - at[1]) ** 2 + (l[2] - at[2]) ** 2, subject = cur.target, lampPower = travelling ? cur.lampPower : cur.lampPower * min(1, reachOf(lamp, subject) / max(.1, reachOf(goal.lamp, goal.target)));
    { const on = app.route === 'home' && pointer && !flight && !calm.matches, k = ease(3.2); look = look.map((v, i) => v + ((on ? pointer[i] - .5 : 0) - v) * k); } // the icons shift a little against the pointer, which lifts them off the cloth
    const s = { ...cur, lamp, lampPower, coin: { ...cur.coin, pos: [...cur.coin.pos] }, book: cur.book, moon: { ...cur.moon, pos: [...cur.moon.pos] }, prism: { ...cur.prism, pos: [...cur.prism.pos] }, tiles: cur.tiles.map((t, i) => { const up = lifts[i] || 0; return { ...t, pos: [t.pos[0] - look[0] * .08, t.pos[1] + up * .20, t.pos[2] - look[1] * .06], tip: t.tip - up * .20 - look[1] * .03, shine: (t.shine || 0) * (1 + up * 1.4) }; }) };

    // ---- the coin comes apart into shares
    if (cutting) { gap += (0 - gap) * ease(16); if (gap < .02) { sharesShown = app.shares; cutting = null; drawShares(); } } else gap += (1 - gap) * ease(8);
    s.coin.gap *= gap; s.coin.shares = s.coin.gap > .0015 ? sharesShown : 1;

    // ---- the Moon
    const degrees = app.route === 'aura' ? lunar(p) : phase; phase += (degrees - phase) * ease(12);
    s.moon.phase = phase * PI / 180; const lit = (1 - Math.cos(s.moon.phase)) / 2;
    s.moon.glow = cur.moon.glow * (.05 + 1.75 * lit ** .8);
    const e = degrees < 0 && degrees > -.05 ? 0 : ((degrees % 360) + 360) % 360, shown = lunarDay(degrees > 359.5 && degrees < 361 ? 359.99 : Math.abs(degrees - 180) < .02 ? 179.99 : e); // the exact full Moon closes Purnima
    s.dial = [cur.dial[0], cur.dial[1], shown.day - 1, 0];

    // ---- the prism finds the light
    const auto = facing(lamp, s.prism.pos, s.prism.h, s.prism.side), fixed = facing(goal.lamp, s.prism.pos, s.prism.h, s.prism.side);
    turn = turnTo(turn, auto, TAU / 3); turn = mix(auto, turnTo(auto, fixed, TAU / 3), cur.prism.lock); s.prism.turn = turn;

    // ---- headings rise out of the table
    let key = heading(p); if (flight && time - flight.at < flight.time * .62) key = null;
    if (key !== text.key) {
      text.v = 0; text.h += (-.004 - text.h) * ease(14);
      if (text.h < .004) {
        text.h = 0; text.key = key;
        if (key) { const c = cast(key), at = sceneOf(key), t = { ...at.title }; t.w *= c.w / 1536; engine.setText(c); Object.assign(text, placeText(at, t, c, aspect)); Object.assign(text, at.text, { h: 0, v: 0, rect: text.rect, foot: text.foot, bound: text.bound, dot: c.dot, color: at.text.color }); }
      }
    } else if (key) {
      const full = cur.text.h * clamp(text.rect[2] / 2.2, .5, 1);
      if (calm.matches) text.h = full; else { text.v += ((full - text.h) * 95 - text.v * 13) * dt; text.h = max(0, text.h + text.v * dt); }
    }
    s.text = { rect: text.rect, foot: text.foot, bound: text.bound, h: text.key ? text.h : 0, color: text.color, metal: text.metal, dot: text.dot, dotColor: text.dotColor };

    // ---- draw only while something changes; then let the picture resolve and rest
    s.time = calm.matches ? 0 : time / 1000; const swaying = alive && app.route === 'lumen', adrift = alive && app.route === 'home' && !flight;
    const flat = [...s.eye, ...s.target, ...s.shift, ...(swaying || adrift ? [0, 0, 0] : lamp), s.fov, s.exposure, ...s.ground, ...s.ambient, swaying || adrift ? 0 : s.lampPower, s.coin.yaw, s.coin.tip, s.coin.gap, s.coin.shares, ...s.coin.pos, s.coin.mirror, ...s.moon.pos, s.moon.phase, s.moon.glow, ...s.prism.pos, s.prism.gain, swaying ? 0 : turn, s.text.h, ...s.dial, s.slit[0], s.slit[1], ...s.tiles.flatMap(t => [...t.pos, t.size, t.yaw]), s.mark[0], s.gloss, s.silk.on, ...s.book.pos, ...lifts];
    const moving = travelling || flat.some((v, i) => abs(v - (settled[i] ?? 1e9)) > 4e-4); settled = moving ? flat : settled;
    if (moving || alive) idle = 0; else idle++;
    if (idle < 46 && (moving || !alive || time - drawn > 13)) { drawn = time; engine.render(s, moving, flight ? flight.place : app.route, alive); overlay(s, p, shown); } // 60 frames a second are plenty for a slow drift
    if ((moving || alive) && gapMs < 120) { slow.push(gapMs); if (slow.length > 36) { const mean = slow.sort((a, b) => a - b)[22]; slow = []; if (mean > (warmed ? 21 : 45) && scale > .42) { scale *= .82; engine.resize(W, H, scale); settled = []; } } }
    if (!root.classList.contains('live')) { root.classList.add('live'); root.classList.remove('booting'); scenes = compose(aspect, H, spare()); if (app.route !== 'home') scrollTo(0, 0); }
  }

  // ---- HTML that sits on the picture
  const objects = $$('.objects a'), shares = $('.shares'), rays = $('.rays'), nap = $('.nap'), slider = $('#lunar');
  const put = (el, x, y) => { el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };
  function overlay(s, p, shown) {
    if (app.route === 'home') {
      nap.style.setProperty('--sheen', 57 - 10 * (s.lamp[0] + 12) + '%'); // the velvet catches the same lamp as the satin
      scenes.home.tiles.slice(0, 3).forEach(({ pos: [x, y, z], size: r }, i) => {
        const [x0, y0] = toScreen(s, [x - r * 1.15, y, z - r * 1.15], aspect), [x1, y1] = toScreen(s, [x + r * 1.15, y, z + r * 1.15], aspect), el = objects[i].style;
        el.setProperty('--x', x0 * W + 'px'); el.setProperty('--y', y0 * H + 'px'); el.setProperty('--w', (x1 - x0) * W + 'px'); el.setProperty('--h', (y1 - y0) * H + 'px');
      });
    }
    if (app.route === 'expenses') {
      const on = p > 1.95 && p < plans.expenses.length + .1 && !flight && !cutting; shares.classList.toggle('on', on);
      $$('span', shares).forEach((el, i) => { const a = (i + .5) / sharesShown * TAU, r = s.coin.r + .17 + (scenes.tall ? .24 : .30), [x, y] = toScreen(s, [s.coin.pos[0] + Math.cos(a) * r, 0, s.coin.pos[2] + Math.sin(a) * r], aspect); put(el, clamp(x * W, 34, W - 34), y * H); });
    }
    if (app.route === 'aura') {
      $('#tithi').textContent = shown.name; $('#phase').textContent = `${shown.phase}, ${shown.lit}% lit`; $('#day').textContent = shown.day;
      const [a, b] = plans.aura.scrub, v = round(clamp((p - a) / (b - a)) * 360); if (document.activeElement !== slider || !slider.matches(':active')) slider.value = v;
      slider.setAttribute('aria-valuetext', `Lunar day ${shown.day}, ${shown.name}, ${shown.phase}`);
    }
    if (app.route === 'lumen') {
      const on = !!app.answer && p > .9 && p < plans.lumen.length + .1; rays.classList.toggle('on', on);
      if (on) {
        const beams = traceBeams(s.lamp, s.prism), exit = beams.exits.find(x => x.out[0] && x.out[17]) || beams.exits[0];
        if (exit) {
          const a = exit.out[0], b = exit.out[17], sweep = Math.sign(a.d[0] * b.d[1] - a.d[1] * b.d[0]);
          [[a, -sweep], [b, sweep]].forEach(([ray, side], i) => { // just outside the edges of the fan
            const reach = scenes.tall ? 1.15 : 1, off = side * (i ? .30 : .22), [x, y] = toScreen(s, [s.prism.pos[0] + ray.at[0] + ray.d[0] * reach - ray.d[1] * off, 0, s.prism.pos[2] + ray.at[1] + ray.d[1] * reach + ray.d[0] * off], aspect);
            put($$('span', rays)[i], clamp(x * W, 30, W - 30), clamp(y * H, 74, H - 24));
          });
        }
      }
    }
    body.classList.toggle('reading', app.route !== 'home' && p > plans[app.route].length + 1.04); // only a closing section taller than the screen passes under the header
    if (app.route !== 'home') $('.more', document.getElementById(app.route)).classList.toggle('here', p > plans[app.route].length + .28);
    const beat = flight && performance.now() - flight.at < flight.time * .66 ? -1 : beatAt(p);
    if (app.route !== 'home') $$('.panel', document.getElementById(app.route)).forEach((el, i) => { el.classList.toggle('on', i === beat); el.inert = i !== beat; });
    if (app.focus && beat === 0) { app.focus = false; $(`#${app.route}-name`).focus({ preventScroll: true }); }
  }
  function drawShares() {
    const n = sharesShown, each = '₹' + 180 / n;
    shares.innerHTML = Array.from({ length: n }, (_, i) => `<span><small>${i ? 'Friend' : 'You'}</small>${each}</span>`).join('');
  }

  // ---- moving between places
  function go(route, instant) {
    const from = app.route; app.route = route; app.answer = null; answer(null, true); hover = -1;
    $$('[data-route]', $('main')).forEach(s => { s.hidden = s.dataset.route !== route; });
    body.dataset.route = root.dataset.route = route; document.title = titles[route];
    $$('#menu a, header > a').forEach(a => { if (a.hash === '#' + route) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--table').trim();
    scrollTo(0, 0); began = performance.now(); pointer = null;
    if (route === 'aura') sought = null, phase = turnTo(tonight > 180 ? tonight - 360 : tonight, phase, 1e9) && (tonight > 180 ? tonight - 360 : tonight);
    if (instant || !cur) { flight = null; app.focus = !!instant && from !== route; return; }
    if (calm.matches) { cur = null; }
    else { const object = { expenses: 'book', aura: 'moon', lumen: 'prism' }[route]; flight = { place: between(from, route), from: cur, at: performance.now(), time: object ? 2500 : 1900, dive: from === 'home' && object ? .66 : .12, object: object || 'moon', home: from === 'home' }; }
    app.focus = route !== 'home';
    if (route === 'home') objects[['expenses', 'aura', 'lumen'].indexOf(from)]?.focus({ preventScroll: true, focusVisible: false });
  }
  const follow = () => { // the first seconds can pass before the other tables are ready: hold the chosen icon up until they are
    const to = read(); if (to === app.route) { hover = -1; body.classList.remove('waiting'); return; }
    const flies = engine.has(between(app.route, to));
    if (flies || app.route !== 'home' && engine.has(to)) { body.classList.remove('waiting'); if (!flies) cur = null; return go(to, !flies); }
    hover = ['expenses', 'aura', 'lumen'].indexOf(to); body.classList.add('waiting');
  };
  addEventListener('hashchange', follow);
  // ---- one scroll past the interactive piece brings the whole closing section in, and one scroll up takes it back
  let glide = null, before = 0, touching = false, settle = 0, wheeled = 0;
  const span = () => { const from = plans[app.route].length * H; return [from, min($('.more', document.getElementById(app.route)).offsetTop, root.scrollHeight - innerHeight)]; };
  function glideTo(top) {
    const from = scrollY, at = performance.now(), time = 1000, run = glide = { top };
    (function go(now) {
      if (glide !== run) return; const t = clamp((now - at) / time), e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      scrollTo({ top: from + (top - from) * e, behavior: 'instant' }); before = scrollY;
      if (t < 1) requestAnimationFrame(go); else { glide = null; wheeled = now; }
    })(at);
  }
  function bridge() {
    if (app.route === 'home' || calm.matches || glide || flight) { before = scrollY; return; }
    const [a, b] = span(), y = scrollY, down = y > before; if (y === before) return; before = y;
    if (y > a + 6 && y < b - 6) { if (touching) return; glideTo(down ? b : a); }
  }
  addEventListener('scroll', () => { clearTimeout(settle); if (coarse.matches) settle = setTimeout(bridge, 90); else bridge(); }, { passive: true }); // a finger's own momentum is never fought: the page finishes the move once it slows
  addEventListener('touchstart', () => { touching = true; glide = null; }, { passive: true });
  for (const end of ['touchend', 'touchcancel']) addEventListener(end, () => { touching = false; clearTimeout(settle); settle = setTimeout(bridge, 90); }, { passive: true });
  addEventListener('wheel', event => { // the tail of the same flick must not carry the page further
    if (glide) { event.preventDefault(); const [a, b] = span(); if (event.deltaY < -30 && glide.top === b) glideTo(a); else if (event.deltaY > 30 && glide.top === a) glideTo(b); return; }
    if (event.timeStamp - wheeled < 140 && !event.ctrlKey) { wheeled = event.timeStamp; event.preventDefault(); }
  }, { passive: false });
  addEventListener('keydown', event => { if (event.key === 'Escape' && !menu.open && app.route !== 'home') location.hash = 'home'; });
  addEventListener('pointermove', event => {
    const { clientX: x, clientY: y } = event;
    if (!pointer && parked && hypot(x - parked[0], y - parked[1]) < 24) return; // each chapter opens in its own light until the pointer really moves
    pointer = [x / W, y / H]; parked = [x, y];
  }, { passive: true });
  addEventListener('pointerdown', event => { if (event.pointerType !== 'mouse' && !event.target.closest('a, button, input')) pointer = [event.clientX / W, event.clientY / H]; }, { passive: true });
  addEventListener('resize', layout);
  objects.forEach((el, i) => {
    el.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') hover = i; }); el.addEventListener('pointerleave', () => { hover = -1; });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) hover = i; }); el.addEventListener('blur', () => { hover = -1; });
  });

  $$('[data-cue]').forEach(b => b.addEventListener('click', () => scrollTo({ top: +b.dataset.cue * H, behavior: calm.matches ? 'instant' : 'smooth' })));
  // ---- lunch
  $$('[data-share]').forEach(button => button.addEventListener('click', () => {
    app.shares = clamp(app.shares + +button.dataset.share, 2, 6); if (app.shares !== sharesShown) cutting = true;
    $$('[data-share]').forEach(b => { b.disabled = app.shares + +b.dataset.share < 2 || app.shares + +b.dataset.share > 6; });
    const mine = 180 / app.shares; $('#people').textContent = `${app.shares} people`;
    $('#split').innerHTML = `You spent <strong>₹${mine}</strong>. Your ${app.shares === 2 ? 'friend owes' : 'friends owe'} you <strong>₹${180 - mine}</strong>, and Expenses keeps the two apart.`;
  }));
  // ---- the lunar month
  const seek = degrees => { const [a, b] = plans.aura.scrub; scrollTo({ top: (a + (b - a) * degrees / 360) * H, behavior: 'instant' }); sought = [degrees, scrollY]; };
  slider.addEventListener('input', () => seek(+slider.value)); $('#tonight').addEventListener('click', () => seek(tonight));
  // ---- the optics question
  const replies = {
    red: () => `Yes. Glass slows red light the least, so it turns the least. ${angles()}`,
    green: () => `Green sits in the middle. Glass slows red light the least, so red turns the least. ${angles()}`,
    violet: () => `Violet turns the most. Glass slows red light the least, so red turns the least. ${angles()}`,
  };
  function angles() {
    const b = traceBeams(lamp, { ...cur.prism, turn }), x = b.exits.find(e => e.out[0] && e.out[17]); if (!x) return '';
    const bend = d => round(Math.acos(clamp(b.dir[0] * d[0] + b.dir[1] * d[1], -1, 1)) * 180 / PI);
    return `On this table, red turns ${bend(x.out[0].d)}° and violet ${bend(x.out[17].d)}°. We used stronger glass than your lab has, to spread the colours out.`;
  }
  const prompt = $('#answer').textContent;
  function answer(colour, quiet) { app.answer = colour; $$('[data-colour]').forEach(b => b.setAttribute('aria-pressed', b.dataset.colour === colour)); $('#answer').textContent = colour ? replies[colour]() : prompt; }
  $$('[data-colour]').forEach(b => b.addEventListener('click', () => answer(b.dataset.colour)));

  layout(); drawShares(); go(read(), true); requestAnimationFrame(step);
  const ready = names => Promise.all(names.map(name => engine.ready(name).then(ok => { if (!ok) return app.plain || engine.has(name) || plain(); settled = []; follow(); })));
  // behind the first view, what a visitor is likeliest to open next
  setTimeout(() => ready(['studio', 'aura', 'expenses', 'lumen']).then(() => ready(['home', 'all'])).then(() => { warmed = true; slow = []; scale = sharpness(); engine.resize(W, H, scale); settled = []; }), 250); // preparing the other pages slows this one for a while, so its sharpness is judged again afterwards
  const warm = Object.keys(words); (function next() { const k = warm.shift(); if (k) (window.requestIdleCallback || setTimeout)(() => { cast(k); next(); }); })();
  window.table = { app, get scenes() { return scenes; }, get ready() { return ['home', 'studio', 'expenses', 'aura', 'lumen', 'all'].map(engine.has); }, get state() { return cur; }, get scale() { return scale; }, get idle() { return idle; }, engine };
}
