import { createEngine, facing, traceBeams } from './engine.js';
import { compose, mix, rayAt, toScreen } from './scenes.js';
import { elongation, lunarDay } from './moon.js';

const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const root = document.documentElement, body = document.body, canvas = $('#table');
const calm = matchMedia('(prefers-reduced-motion: reduce)'), coarse = matchMedia('(pointer: coarse)'), low = matchMedia('(max-height: 480px) and (min-aspect-ratio: 1/1)'); // low: a phone on its side
const { PI, min, max, abs, exp, hypot, round } = Math, TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const turnTo = (a, b, period) => a + ((b - a) % period + period * 1.5) % period - period / 2; // nearest equivalent angle

// Each story is a few resting places, one screen apart, and a single scroll carries you from one to the next.
// length: how many screens it scrolls before the closing section. moves: when the camera travels. panels: when each shows. rests: where the page may stop.
const steps = n => ({ length: n - 1, moves: Array.from({ length: n }, (_, i) => [i + .05, i + .95]), panels: Array.from({ length: n }, (_, i) => [i ? i - .3 : -1, i + .3]), rests: Array.from({ length: n }, (_, i) => [i, i]) });
const plans = {
  expenses: steps(3), lumen: steps(2), studio: steps(4),
  aura: { length: 3, moves: [[.05, .95], [3.05, 3.95]], panels: [[-1, .3], [.7, 3.3]], rests: [[0, 0], [1, 3]], scrub: [1, 3] }, // the lunar month is scrubbed by scrolling
};
// Every place has an address of its own. The page it was opened on brings the others in, so moving between them never leaves the table.
const base = new URL('./', import.meta.url), places = { home: '', expenses: 'expenses/', aura: 'aura/', lumen: 'lumen/', studio: 'about.html' }, routes = Object.keys(places);
const published = {}; // the live build fills this in: the name each picture is published under
const addressOf = route => new URL(places[route], base).href, asset = name => new URL(published[name] ?? `assets/${name}`, base).href;
const routeOf = href => { const url = new URL(href, location.href); if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return null; const tail = url.pathname.slice(base.pathname.length).replace(/index\.html$/, ''); return routes.find(r => places[r] === tail) ?? null; };
const read = () => routeOf(location.href) || 'home';
const legacy = () => { const r = location.hash.slice(1); if (routes.includes(r)) history.replaceState(null, '', addressOf(r)); }; // addresses from before each place had its own
const own = body.dataset.route, heads = {}, app = { route: own, shares: 3, answer: null };

const menu = $('#menu');
start().catch(error => { console.error(error); plain(); });
function plain() { // no live table: show this page as a document, with ordinary links
  app.plain = true; root.classList.remove('booting', 'live', 'opening'); if (own !== read() && app.route === own) return location.reload();
  $$('main > [data-route]').forEach(s => { if (s.dataset.route === app.route) s.hidden = false; else s.remove(); }); $$('.panel').forEach(p => { p.inert = false; });
}
async function gather() { // bring in the other places
  const settle = (doc, route, from) => {
    $$('a[href], img[src], link[rel=icon]', doc).forEach(el => { const name = el.matches('img') ? 'src' : 'href', value = el.getAttribute(name); if (value[0] !== '#') el.setAttribute(name, new URL(value, from).href); });
    heads[route] = { title: doc.title, about: $('meta[name=description]', doc).content, canonical: $('link[rel=canonical]', doc).href }; return $('main > [data-route]', doc);
  };
  settle(document, own, location.href); legacy(); // only now that every link on this page is written out in full
  const others = routes.filter(r => r !== own), found = await Promise.all(others.map(async r => { const reply = await fetch(addressOf(r)); if (!reply.ok) throw new Error(`${r}: ${reply.status}`); return settle(new DOMParser().parseFromString(await reply.text(), 'text/html'), r, addressOf(r)); }));
  const mark = location.hash.slice(1); $$('[data-mark]', $('main')).forEach(el => { if (el.id !== mark) el.removeAttribute('id'); });
  found.forEach(section => { section.hidden = true; $$('[data-mark]', section).forEach(el => el.removeAttribute('id')); $('main').append(section); });
}

const CRESCENT = 48, GIBBOUS = 128; // degrees past new: the Moon AURA opens on, and the one above its closing words
const between = (a, b) => a === b || a === 'home' ? b : b === 'home' ? a : 'all'; // which of the engine's programs a journey needs
async function start() {
  let cloth = innerWidth / innerHeight < .82; const clothOf = tall => tall ? 'satin-tall' : 'satin'; // a phone's satin hangs lengthwise
  const [moon, icons, satin] = ['moon', 'icons', clothOf(cloth)].map(name => Object.assign(new Image(), { src: asset(name + '.webp') }));
  const stalled = new Promise((_, no) => setTimeout(no, 15000, new Error('The table took too long to load')));
  const lit = window.opening?.step ?? (() => {}), came = thing => thing.then(() => lit()); lit(); // each piece that arrives lights a little more of the logo
  const pages = gather(), early = read() === 'aura', risen = moon.decode(); risen.catch(() => {}); // only AURA opens on the Moon; everywhere else it is hung behind the first view
  const letters = Promise.all(['400 99px "DM Sans"', '500 16px "DM Sans"', '600 99px Manrope', '500 99px Manrope', '500 99px "Cormorant Garamond"', 'italic 500 99px "Cormorant Garamond"', '500 99px Outfit'].map(face => document.fonts.load(face, 'gLitCh ₹1')));
  const pictures = Promise.race([stalled, Promise.all([came(pages), came(letters), came(icons.decode()), came(satin.decode()), early && risen])]);
  const engine = await createEngine(canvas, { moon, risen: early ? null : risen, icons, satin, tall: cloth, onLost: plain, place: read(), pictures });
  if (!engine) { await pictures; return plain(); }
  lit(); const hung = early ? Promise.resolve(true) : risen.then(() => { engine.hang(moon); return true; }, () => false);
  const tonight = elongation(), now = lunarDay(tonight);
  const note = $('.tonight'); $('span', note).textContent = `${now.phase.toLowerCase()}, ${now.lit}% of the disc`; note.hidden = false;

  let W = 0, H = 0, aspect = 1, scenes, cur, flight = null, last = performance.now(), began = last, scale = 0, slow = [], idle = 0, drawn = 0;
  let pointer = null, parked = null, lamp = [0, 3, 0], phase = 0, turn = 0, hover = -1, lifts = [0, 0, 0], gap = 1, sharesShown = app.shares, cutting = null, settled = [], look = [0, 0], sought = null, warmed = false, dawnAt = 0, waxed = 0, lampAt = 0, held = -1, hold = 0, shownPower = null, kept = 0, swing = [0, 0], backs = [0, 0, 0], apart = [[0, 0], [0, 0], [0, 0]], beside = 0; // held: the icon waiting in the air for its page; hold: how far the light has gathered on it; kept: how far through the story the last picture was

  const chapterOf = route => $(`main > article[data-route=${route}]`);
  const ruler = body.appendChild(Object.assign(document.createElement('i'), { ariaHidden: 'true' })); ruler.style.cssText = 'position:fixed;visibility:hidden;width:100vw;height:var(--short)'; // what is left of the screen while a phone's browser shows its bars
  function layout() {
    const w = root.clientWidth, h = canvas.clientHeight || innerHeight;
    if (w < 40 || h < 40 || w === W && h === H) return; // a tab opened behind, or tools docking beside it, can leave the page without any size for a moment
    const was = H && h !== H && kept; W = w; H = h; aspect = W / H; root.classList.toggle('tall', aspect < .82);
    if (aspect < .82 !== cloth) { const tall = cloth = !cloth, image = Object.assign(new Image(), { src: asset(clothOf(tall) + '.webp') }); image.decode().then(() => { if (cloth === tall && !app.plain) { engine.drape(image); settled = []; } }); engine.print(tall); }
    scale = scale ? min(scale, sharpness()) : sharpness(); engine.resize(W, H, scale); settled = []; idle = 0; // a new size always needs a new picture
    for (const [id, plan] of Object.entries(plans)) chapterOf(id).style.setProperty('--length', plan.length);
    scenes = compose(aspect, H, spare()); if (was) stay(was);
  }
  function stay(p) { // the story keeps its place when a phone is turned or a window changes its shape
    const { length, scrub } = plans[app.route], last = p > length + .5; glide = null;
    scrollTo({ top: last ? marks().at(-1)[0] : (scrub && p > scrub[0] && p < scrub[1] ? p : round(p)) * H, behavior: 'instant' }); before = scrollY;
  }
  // Where the words of each later step begin, as a share of the height. A step whose words would run past what is visible starts higher instead. (The first panel stands where the style sheet puts it, so it never moves as the table arrives.)
  function stand(id, article) {
    const at = { studio: [.36, .43], expenses: [.34, .50], lumen: [.38, .52], aura: [.33, H < 600 ? .42 : H < 700 ? .48 : .51] }[id][+cloth], highest = 74 + (cloth ? .17 * H : 0);
    return min(...$$('.panel', article).slice(1).map((p, i) => {
      const said = $('#answer', p); let taller = 0;
      if (said) { const twin = said.cloneNode(); twin.removeAttribute('id'); twin.removeAttribute('aria-live'); twin.textContent = longest; twin.style.cssText = `position:absolute;visibility:hidden;width:${said.offsetWidth}px`; said.after(twin); taller = max(0, twin.offsetHeight - said.offsetHeight); twin.remove(); } // leave room for the longest answer
      const y = max(highest, min(H * (id === 'expenses' && !cloth && i ? .36 : at), ruler.offsetHeight - p.offsetHeight - taller - 16)); p.style.setProperty('--y', y + 'px'); return y;
    })) / H;
  }
  function spare() { // the space each closing section leaves for its object; where there is hardly any, the section gets a plain ground instead
    const room = { edge: parseFloat(getComputedStyle($('header')).paddingLeft) / W, low: low.matches }; if (!root.classList.contains('live')) return room; // edge: the one line everything on the left keeps to
    for (const id of Object.keys(plans)) {
      const article = chapterOf(id), more = $('.more', article), was = article.hidden; article.hidden = false; room[id + 'Step'] = stand(id, article);
      const tall = aspect < .82, top = $(tall ? 'h2' : 'dl', more).offsetTop / H; room[id] = top; more.classList.toggle('tight', top < (tall ? .22 : .42) || !tall && H < 480); if (id === 'lumen' || id === 'aura') room[id === 'aura' ? 'title' : 'words'] = $('.panel', article).offsetTop / H; article.hidden = was;
    }
    if (aspect < .82) { // Velvett stands at the foot of what is visible, the table is as tall as the page can ever be
      const home = $('#home'), was = home.hidden; home.hidden = false; const line = $('h1', home), v = $('.velvett', home); room.home = [line.offsetTop + line.offsetHeight, v.offsetTop + min(0, ruler.offsetHeight - home.clientHeight)].map(y => y / H); home.hidden = was;
    }
    return room;
  }
  const sharpness = () => min(max(devicePixelRatio || 1, 1.35), 1.6, Math.sqrt(3.4e6 / (W * H)));
  const progress = () => app.route === 'home' || root.classList.contains('booting') ? 0 : scrollY / H;

  // The scene the current route and scroll position ask for.
  function wanted(p) {
    if (app.route === 'home') return scenes.home;
    const list = scenes[app.route], { moves } = plans[app.route]; let s = list[0];
    moves.forEach(([a, b], i) => { if (p > a) s = calm.matches ? (p > (a + b) / 2 ? list[i + 1] : s) : mix(s, list[i + 1], smooth(a, b, p)); });
    if (p > 0 && p < 1 && (app.route === 'aura' || app.route === 'lumen')) { // the icon goes with the words it belongs to: at once, and where it stands
      const here = 1 - smooth(.04, .26, p); s = { ...s, tiles: s.tiles.map((t, i) => { const a = list[0].tiles[i]; return a.pos[1] < 0 ? t : { ...a, pos: [a.pos[0], a.pos[1] * here, a.pos[2]], size: a.size * here }; }) };
    }
    return s;
  }
  const beatAt = p => plans[app.route]?.panels.findIndex(([a, b]) => p >= a && p < b) ?? -1;

  function lunar(p) { // elongation in degrees, following the scroll
    if (sought && abs(scrollY - sought[1]) < 1) return sought[0]; // a day chosen on the slider is exact, whatever a pixel of scrolling is worth
    const [a, b] = plans.aura.scrub; if (p < a) return turnTo(0, tonight, 360) * (1 - smooth(.1, a, p)); // from tonight's Moon the short way to the new Moon
    return p <= b ? (p - a) / (b - a) * 360 : 360 + GIBBOUS * smooth(plans.aura.length, plans.aura.length + .8, p); // a whole month, from one new Moon to the next
  }

  function step(time) {
    if (app.plain) return;
    requestAnimationFrame(step);
    const gapMs = time - last; last = time; if (document.hidden) return; if (!scenes) { layout(); if (!scenes) return; }
    if (root.classList.contains('booting')) began = time; // the lamp starts from where the still picture has it
    const dt = clamp(gapMs / 1000, 0, .05), p = kept = progress(), ease = rate => calm.matches ? 1 : 1 - exp(-dt * rate);
    let goal = wanted(p);
    const alive = !calm.matches && (app.route === 'home' || app.route === 'lumen' && p < .9); // the satin and the beam never quite hold still

    // ---- light
    const base = goal.lamp, limit = goal.reach; let to = [...base];
    if (pointer && goal.follow) {
      const at = rayAt(cur || goal, pointer[0], pointer[1], aspect, base[1]);
      to = app.route === 'home' ? to : mix(base, [clamp(at[0], limit[0], limit[1]), base[1], clamp(at[2], limit[2], limit[3])], goal.follow);
    } else if (app.route === 'home') { // the daylight comes in once as the page opens
      if (!calm.matches && !pointer && !lampAt) to[0] -= 9 * (1 - smooth(0, 3, (time - began) / 1000));
    }
    { // the pointer leads the lamp, and every shade on the cloth swings the other way, much further than the icons shift
      const on = app.route === 'home' && pointer && !calm.matches, k = ease(2.2); swing = swing.map((v, i) => v + ((on ? pointer[i] - .5 : 0) - v) * k);
    }
    if (app.route === 'home') { if (!calm.matches) { const k = time / 1000; to[0] += 4.4 * swing[0] + 1.1 * Math.sin(k * .21); to[2] += 4.4 * swing[1] + 1.3 * Math.sin(k * .16 + 1); } } // it drifts a little by itself
    else if (!pointer && goal.follow && !calm.matches && time - began < 24000) {
      const k = (time - began) / 1000; to = [base[0] + (scenes.tall ? .16 : .5) * (1 - Math.cos(k * .42)), base[1], base[2] + Math.sin(k * .33) * .45];
    }
    // After the logo's opening the light starts where the logo stood, low over the middle, and climbs to its own place while the icons are set down.
    const up = !root.classList.contains('opening') || app.route !== 'home' || calm.matches ? 1 : root.classList.contains('booting') ? 0 : 1, rise = lampAt ? clamp((time - lampAt - 400) / 1400) : up, climb = smooth(0, 1, rise);
    if (app.route === 'home' && climb < 1) to = mix([0, 5.4, -1.2], to, climb);
    hold += ((held >= 0 && app.route === 'home' ? 1 : 0) - hold) * ease(held >= 0 ? 2.6 : 3.4); if (hold < .002) hold = 0;
    if (held >= 0 && !calm.matches) { const [x, , z] = goal.tiles[held].pos, k = time / 1000; to = mix(to, [x - 1.15 + .16 * Math.sin(k * 1.1), 2.7, z - 1.05 + .13 * Math.cos(k * .9)], hold); } // the lamp comes down over the icon that was chosen, and the rest of the cloth falls back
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
      const chosen = app.route !== 'home' ? -1 : held >= 0 ? held : hover; // while a page is being readied, its icon waits in the air
      lifts = lifts.map((v, i) => v + ((chosen === i ? held === i ? 2.1 : 1 : 0) - v) * ease(4.5)); objects.forEach((el, i) => el.classList.toggle('on', i === chosen));
      backs = backs.map((v, i) => v + ((chosen >= 0 && chosen !== i ? 1 : 0) - v) * ease(3.6)).map(v => v < .002 ? 0 : v); // the other two step back a little and lose their edge
      apart = [0, 1, 2].map(i => { const a = goal.tiles[i].pos, b = goal.tiles[chosen >= 0 ? beside = chosen : beside].pos, d = [a[0] - b[0], a[2] - b[2]], l = hypot(...d) || 1, far = calm.matches || i === beside ? 0 : backs[i] * .11; return [d[0] / l * far, d[1] / l * far]; });
    }
    if (!travelling) { const k = ease(6.5); lamp = lamp.map((v, i) => v + (to[i] - v) * k); }
    // Bringing the lamp nearer never makes it brighter: a hand would turn it down.
    const reachOf = (l, at) => (l[0] - at[0]) ** 2 + (l[1] - at[1]) ** 2 + (l[2] - at[2]) ** 2, subject = cur.target, lampPower = travelling ? cur.lampPower : cur.lampPower * min(1, reachOf(lamp, subject) / max(.1, reachOf(goal.lamp, goal.target))); shownPower = lampPower;
    { const on = app.route === 'home' && pointer && !flight && !calm.matches, k = ease(3.2); look = look.map((v, i) => v + ((on ? pointer[i] - .5 : 0) - v) * k); } // the icons shift a little against the pointer, which lifts them off the cloth
    const s = { ...cur, lamp, lampPower, coin: { ...cur.coin, pos: [...cur.coin.pos] }, book: cur.book, moon: { ...cur.moon, pos: [...cur.moon.pos] }, prism: { ...cur.prism, pos: [...cur.prism.pos] }, tiles: cur.tiles.map((t, i) => { const up = lifts[i] || 0; return { ...t, pos: [t.pos[0] - look[0] * .11 + (apart[i]?.[0] || 0), t.pos[1] + up * .20, t.pos[2] - look[1] * .09 + (apart[i]?.[1] || 0)], tip: t.tip - up * .20 - look[1] * .03, shine: (t.shine || 0) * (1 + up * 1.4) }; }) };

    // ---- the coin comes apart into shares
    if (cutting) { gap += (0 - gap) * ease(16); if (gap < .02) { sharesShown = app.shares; cutting = null; drawShares(); } } else gap += (1 - gap) * ease(8);
    s.coin.gap *= gap; s.coin.shares = s.coin.gap > .0015 ? sharesShown : 1;

    // ---- the Moon
    let degrees = app.route === 'aura' ? lunar(p) : phase; // opened directly, AURA begins with the crescent in its still picture, and the month runs on to tonight
    if (app.route === 'aura' && !calm.matches && (waxed || root.classList.contains('booting'))) { const k = waxed ? smooth(0, 1, (time - waxed) / 2400) : 0; if (k < 1 && p < .1) degrees = phase = mix(CRESCENT, tonight, k); else { waxed = 0; phase = turnTo(degrees, phase, 360); } }
    phase += (turnTo(phase, degrees, 360) - phase) * ease(12); // the short way round, so choosing another day never spins it through a month
    s.moon.phase = phase * PI / 180; const lit = (1 - Math.cos(s.moon.phase)) / 2;
    s.moon.glow = cur.moon.glow * (.05 + 1.75 * lit ** .8);
    const e = degrees < 0 && degrees > -.05 ? 0 : ((degrees % 360) + 360) % 360, shown = lunarDay(degrees > 359.5 && degrees < 361 ? 359.99 : abs(degrees - 180) < .02 ? 179.99 : e); // the exact full Moon closes Purnima, and the month's end closes Amavasya
    shown.at = clamp(degrees, 0, 360); shown.tonight = abs(e - tonight) < .6;
    s.dial = [cur.dial[0], cur.dial[1], shown.day - 1, 0];

    // ---- the prism finds the light
    const auto = facing(lamp, s.prism.pos, s.prism.h, s.prism.side), fixed = facing(goal.lamp, s.prism.pos, s.prism.h, s.prism.side);
    turn = turnTo(turn, auto, TAU / 3); turn = mix(auto, turnTo(auto, fixed, TAU / 3), cur.prism.lock); s.prism.turn = turn;

    // ---- Lumen's light comes on once: the beam crosses the table, the glass lights, and the colours open over the book
    const shone = app.route !== 'lumen' || calm.matches ? 1 : clamp((time - dawnAt) / 1700); s.dawn = shone < 1 ? mix(-7.4, 5.4, shone * shone * (3 - 2 * shone)) : Math.hypot(s.pages.pos[0] - s.prism.pos[0], s.pages.pos[2] - s.prism.pos[2]) + 1.6; // the colours end where they land
    if (shone < 1) { const k = .42 + .58 * smooth(.5, 1, shone); s.ambient = s.ambient.map(v => v * mix(1, k, travelling ? along : 1)); }

    if (app.route === 'home' && climb < 1) {
      s.lampPower *= .03 + .97 * climb; s.exposure *= .28 + .72 * climb; for (const k of ['ambient', 'sky']) s[k] = s[k].map(v => v * (.25 + .75 * climb));
      s.tiles = s.tiles.map((t, i) => { const down = 1 - smooth(.06 + i * .11, .52 + i * .11, rise); return i > 2 || !down ? t : { ...t, pos: [t.pos[0], t.pos[1] + down * 1.1, t.pos[2]], yaw: t.yaw + down * .22 }; });
    }
    if (hold) { s.lampPower *= 1 - .12 * hold; for (const k of ['ambient', 'sky']) s[k] = s[k].map(v => v * (1 - .72 * hold)); if (held >= 0 && !calm.matches) { const t = s.tiles[held], k = time / 1000; s.tiles[held] = { ...t, pos: [t.pos[0], t.pos[1] + .05 * hold * Math.sin(k * 1.9), t.pos[2]], yaw: t.yaw + .035 * hold * Math.sin(k * 1.3) }; } }
    { // light and shade travel over the cloth: slowly by themselves, and further when the pointer leads the lamp
      const k = calm.matches ? 0 : time / 1000; s.glide = [k * .105 + 1.5 * swing[0], .22 * Math.sin(k * .09) + 1.1 * swing[1]];
      s.soft = s.tiles.slice(0, 3).map((t, i) => { const [x, y] = toScreen(s, t.pos, aspect), [, v] = toScreen(s, [t.pos[0], t.pos[1], t.pos[2] + t.size], aspect); return [x, 1 - y, max(.01, abs(v - y) * 1.9), backs[i]]; });
    }
    // ---- draw only while something changes; then let the picture resolve and rest
    s.time = calm.matches ? 0 : time / 1000; const swaying = alive && app.route === 'lumen', adrift = alive && app.route === 'home' && !flight;
    const flat = [...s.eye, ...s.target, ...s.shift, ...(swaying || adrift ? [0, 0, 0] : lamp), s.fov, s.exposure, ...s.ground, ...s.ambient, swaying || adrift ? 0 : s.lampPower, s.coin.yaw, s.coin.tip, s.coin.gap, s.coin.shares, ...s.coin.pos, s.coin.mirror, ...s.moon.pos, s.moon.phase, s.moon.glow, ...s.prism.pos, s.prism.gain, swaying ? 0 : turn, ...s.dial, s.slit[0], s.slit[1], s.dawn, ...s.pages.pos, ...s.tiles.flatMap(t => [...t.pos, t.size, t.yaw]), s.mark[0], s.gloss, s.silk.on, climb, ...s.book.pos, ...lifts, ...backs];
    if (!flat.every(Number.isFinite)) { cur = flight = pointer = null; look = [0, 0]; phase = turn = 0; settled = []; return; } // one bad number would otherwise stay in the light for good: begin again from the scene itself
    const moving = travelling || flat.some((v, i) => abs(v - (settled[i] ?? 1e9)) > 4e-4); settled = moving ? flat : settled;
    if (moving || alive) idle = 0; else idle++;
    if (idle < 46 && (moving || !alive || time - drawn > 13)) { drawn = time; engine.render(s, moving, flight ? flight.place : app.route, alive, calm.matches); overlay(s, p, shown); } // 60 frames a second are plenty for a slow drift
    if ((moving || alive) && gapMs < 120) { slow.push(gapMs); if (slow.length > 36) { const mean = slow.sort((a, b) => a - b)[22]; slow = []; if (mean > (warmed ? 21 : 45) && scale > .42) { scale *= .82; engine.resize(W, H, scale); settled = []; } } }
    if (root.classList.contains('booting')) { // the first picture is ready: it fades in over the still one
      const read = scrollY > H * .5, show = () => { root.classList.add('live'); root.classList.remove('booting'); if (app.route === 'home') { scenes = compose(aspect, H, spare()); cur = null; overlay(scenes.home, 0, []); } };
      if (app.route === 'home' && root.classList.contains('opening') && window.opening) { if (opening.arrive(show)) lampAt = time; } else { root.classList.remove('opening'); show(); }
      began = time; if (dawnAt > 0) dawnAt = time + 700; waxed = app.route === 'aura' && !calm.matches ? time + 500 : 0;
      scenes = compose(aspect, H, spare()); if (app.route !== 'home') { land(location.hash.slice(1)); if (read && !location.hash) scrollTo(0, marks().at(-1)[0]); } // someone already reading below stays there
      setTimeout(() => root.classList.add('opened'), 1700);
    }
  }

  // ---- HTML that sits on the picture
  const objects = $$('.objects a'), shares = $('.shares'), rays = $('.rays'), nap = $('.nap'), slider = $('#lunar');
  const put = (el, x, y) => { el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };
  function overlay(s, p, shown) {
    if (app.route === 'home') {
      nap.style.setProperty('--sheen', 57 - 10 * (s.lamp[0] + 12) + '%'); // the velvet catches the same lamp as the satin
      scenes.home.tiles.slice(0, 3).forEach(({ pos: [x, y, z], size: r }, i) => {
        const [x0, y0] = toScreen(s, [x - r * 1.15, y, z - r * 1.15], aspect), [x1, y1] = toScreen(s, [x + r * 1.15, y, z + r * 1.15], aspect), el = objects[i].style;
        const [u, v] = toScreen(s, [x + apart[i][0], y, z + apart[i][1]], aspect), [u0, v0] = toScreen(s, [x, y, z], aspect); el.setProperty('--aside', `${((u - u0) * W).toFixed(2)}px ${((v - v0) * H).toFixed(2)}px`); // a name goes with its icon
        el.setProperty('--x', x0 * W + 'px'); el.setProperty('--y', y0 * H + 'px'); el.setProperty('--w', (x1 - x0) * W + 'px'); el.setProperty('--h', (y1 - y0) * H + 'px');
      });
    }
    if (app.route === 'expenses') {
      const on = p > 1.7 && p < plans.expenses.length + .1 && !flight && !cutting; shares.classList.toggle('on', on);
      $$('span', shares).forEach((el, i) => { const a = (i + .5) / sharesShown * TAU, r = s.coin.r + .17 + (scenes.tall ? .24 : .30), [x, y] = toScreen(s, [s.coin.pos[0] + Math.cos(a) * r, 0, s.coin.pos[2] + Math.sin(a) * r], aspect); put(el, clamp(x * W, 34, W - 34), y * H); });
    }
    if (app.route === 'aura') {
      $('#tithi').textContent = shown.name; $('#phase').textContent = `${shown.phase}, ${shown.lit}% lit${shown.tonight ? ' tonight' : ''}`; $('#day').textContent = shown.day;
      if (document.activeElement !== slider || !slider.matches(':active')) slider.value = round(shown.at);
      slider.setAttribute('aria-valuetext', `Lunar day ${shown.day}, ${shown.name}, ${shown.phase}`);
    }
    if (app.route === 'lumen') {
      const on = !!app.answer && p > .7 && p < plans.lumen.length + .1; rays.classList.toggle('on', on);
      if (on) {
        const beams = traceBeams(s.lamp, s.prism), exit = beams.exits.find(x => x.out[0] && x.out[17]) || beams.exits[0];
        if (exit) {
          const a = exit.out[0], b = exit.out[17], sweep = Math.sign(a.d[0] * b.d[1] - a.d[1] * b.d[0]);
          [[a, -sweep], [b, sweep]].forEach(([ray, side], i) => { // on the dark table between the glass and the book, just outside the fan
            const at = off => { const r = i ? scenes.tall ? .22 : .38 : .44, [x, y] = toScreen(s, [s.prism.pos[0] + ray.at[0] + ray.d[0] * r - ray.d[1] * off, 0, s.prism.pos[2] + ray.at[1] + ray.d[1] * r + ray.d[0] * off], aspect); return [x * W, y * H]; };
            const [x, y] = at(side * .06), [u, v] = at(side * .26), l = Math.hypot(u - x, v - y) || 1, dx = (u - x) / l, dy = i ? 0 : (v - y) / l, far = 24 * Math.abs(dx) + 10 * Math.abs(dy) + 9; // clear of the light by the word's own size
            put($$('span', rays)[i], clamp(x + dx * far, 30, W - 30), clamp(y + dy * far, 74, H - 24));
          });
        }
      }
    }
    body.classList.toggle('reading', app.route !== 'home' && p > plans[app.route].length + 1.04); // only a closing section taller than the screen passes under the header
    if (app.route !== 'home') $('.more', chapterOf(app.route)).classList.toggle('here', p > plans[app.route].length + .28);
    const beat = flight && performance.now() - flight.at < flight.time * .66 ? -1 : beatAt(p);
    if (app.route !== 'home') $$('.panel', chapterOf(app.route)).forEach((el, i) => { el.classList.toggle('on', i === beat); el.inert = i !== beat; });
    if (app.focus && beat === 0) { app.focus = false; $(`#${app.route}-name`).focus({ preventScroll: true }); }
  }
  function drawShares() {
    const n = sharesShown, each = '₹' + 180 / n;
    shares.innerHTML = Array.from({ length: n }, (_, i) => `<span><small>${i ? 'Friend' : 'You'}</small>${each}</span>`).join('');
  }

  // ---- moving between places
  function go(route, instant) {
    const from = app.route; app.route = route; app.answer = null; answer(null, true); hover = held = -1;
    $$('[data-route]', $('main')).forEach(s => { s.hidden = s.dataset.route !== route; });
    body.dataset.route = root.dataset.route = route; document.title = heads[route].title; $('link[rel=canonical]').href = heads[route].canonical; $('meta[name=description]').content = heads[route].about;
    $$('#menu a, header > a').forEach(a => { if (routeOf(a.href) === route) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--table').trim();
    if (!root.classList.contains('booting')) scrollTo(0, 0); // whoever began reading early keeps their place
    began = performance.now(); pointer = null;
    if (route === 'aura') sought = null, phase = turnTo(tonight > 180 ? tonight - 360 : tonight, phase, 1e9) && (tonight > 180 ? tonight - 360 : tonight);
    dawnAt = route !== 'lumen' ? dawnAt : dawnAt ? -1e9 : performance.now() + (instant || !cur ? 500 : 1900); // once a visit
    if (instant || !cur) { flight = null; app.focus = !!instant && from !== route; return; }
    if (calm.matches) { cur = null; }
    else { const object = { expenses: 'book', aura: 'moon', lumen: 'prism' }[route]; flight = { place: between(from, route), from: { ...cur, lampPower: shownPower ?? cur.lampPower }, at: performance.now(), time: object ? 2500 : 1900, dive: from === 'home' && object ? .66 : .12, object: object || 'moon', home: from === 'home' }; }
    app.focus = route !== 'home';
    if (route === 'home') objects[['expenses', 'aura', 'lumen'].indexOf(from)]?.focus({ preventScroll: true, focusVisible: false });
  }
  const follow = () => { // the first seconds can pass before the other tables are ready: hold the chosen icon up until they are
    const to = read(); if (to === app.route) { if (held >= 0) hover = held = -1; body.classList.remove('waiting'); return; }
    const flies = engine.has(between(app.route, to));
    if (flies || app.route !== 'home' && engine.has(to)) { body.classList.remove('waiting'); if (!flies) cur = null; return go(to, !flies); }
    held = ['expenses', 'aura', 'lumen'].indexOf(to); body.classList.add('waiting'); begin(app.route === 'home' ? between('home', to) : to);
  };
  const visit = route => { history[body.classList.contains('waiting') ? 'replaceState' : 'pushState'](null, '', addressOf(route)); follow(); };
  addEventListener('popstate', follow); addEventListener('hashchange', () => { legacy(); follow(); }); history.scrollRestoration = 'manual';
  addEventListener('click', event => { // links between places move across the table; everything else is an ordinary link
    const a = event.target.closest?.('a[href]'), to = a && !a.target && !a.hash && routeOf(a.href); if (!to || app.plain || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); if (to !== app.route) visit(to); else if (scrollY) glideTo(0);
  });
  function land(id) { // an address can point at one part of a page
    const el = id ? document.getElementById(id) : null, i = el ? $$('.panel', chapterOf(app.route)).indexOf(el.closest('.panel')) : 0; scrollTo(0, i < 0 ? marks().at(-1)[0] : i * H); el?.removeAttribute('id');
  }
  // ---- one scroll carries the page from one resting place to the next, and one scroll back returns it
  let glide = null, before = 0, touching = false, settle = 0, wheeled = 0, ended = 0, reached = 0;
  const marks = () => [...plans[app.route].rests.map(r => r.map(v => v * H)), [min($('.more', chapterOf(app.route)).offsetTop, root.scrollHeight - innerHeight), 1e9]];
  const gapAt = y => { const m = marks(), i = m.findIndex(([, end], k) => m[k + 1] && y > end + 5 && y < m[k + 1][0] - 5); return i < 0 ? null : [m[i][1], m[i + 1][0]]; };
  function glideTo(top, gap) {
    if (calm.matches) return scrollTo({ top, behavior: 'instant' });
    const from = scrollY, at = performance.now(), run = glide = { top, gap };
    (function go(now) {
      if (glide !== run) return; const t = clamp((now - at) / 1000), e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      scrollTo({ top: from + (top - from) * e, behavior: 'instant' }); before = scrollY;
      if (t < 1) requestAnimationFrame(go); else { glide = null; ended = now; }
    })(at);
  }
  function bridge() {
    if (app.route === 'home' || calm.matches || glide || flight) { before = scrollY; return; }
    const y = scrollY, down = y > before; if (y === before) return; before = y;
    if (touching || !coarse.matches && performance.now() - reached > 500) return; // someone dragging the scroll bar goes where they like
    const gap = gapAt(y); if (gap) glideTo(gap[+down], gap);
  }
  addEventListener('scroll', () => { clearTimeout(settle); if (coarse.matches) settle = setTimeout(bridge, 90); else bridge(); }, { passive: true }); // a finger's own momentum is never fought: the page finishes the move once it slows
  addEventListener('scrollend', () => { if (app.route === 'home' || calm.matches || glide || flight || touching || coarse.matches) return; const y = scrollY, gap = gapAt(y); if (gap) glideTo(gap[+(y - gap[0] > gap[1] - y)], gap); }); // but nothing is left standing between two places
  addEventListener('touchstart', () => { touching = true; glide = null; }, { passive: true });
  for (const end of ['touchend', 'touchcancel']) addEventListener(end, () => { touching = false; clearTimeout(settle); settle = setTimeout(bridge, 90); }, { passive: true });
  addEventListener('wheel', event => {
    if (event.ctrlKey) return; const now = performance.now(), running = now - wheeled < 140; wheeled = reached = now;
    if (glide) { event.preventDefault(); if (glide.gap && abs(event.deltaY) > 30) { const to = glide.gap[+(event.deltaY > 0)]; if (to !== glide.top) glideTo(to, glide.gap); } }
    else if (now - ended < 160 || running && now - ended < 1500 && abs(event.deltaY) < 60) event.preventDefault(); // the tail of the same flick must not carry the page further
  }, { passive: false });
  addEventListener('keydown', event => {
    reached = performance.now(); if (app.route === 'home' || menu.open || event.target.matches?.('input') || !['Home', 'End'].includes(event.key)) return;
    event.preventDefault(); glideTo(event.key === 'Home' ? 0 : marks().at(-1)[0]);
  });
  addEventListener('keydown', event => { if (event.key === 'Escape' && !menu.open && app.route !== 'home') visit('home'); });
  addEventListener('pointermove', event => {
    const { clientX: x, clientY: y } = event;
    if (!pointer && parked && hypot(x - parked[0], y - parked[1]) < 24) return; // each chapter opens in its own light until the pointer really moves
    pointer = [x / W, y / H]; parked = [x, y];
  }, { passive: true });
  addEventListener('pointerdown', event => { if (event.pointerType !== 'mouse' && !event.target.closest('a, button, input')) pointer = [event.clientX / W, event.clientY / H]; }, { passive: true });
  addEventListener('resize', layout);
  new ResizeObserver(() => { if (scenes && root.classList.contains('live')) { scenes = compose(aspect, H, spare()); settled = []; idle = 0; } }).observe(ruler); // the visible height can settle a moment after the resize itself
  objects.forEach((el, i) => {
    el.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') hover = i; }); el.addEventListener('pointerleave', () => { hover = -1; });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) hover = i; }); el.addEventListener('blur', () => { hover = -1; });
  });

  $$('[data-cue]').forEach(b => b.addEventListener('click', () => glideTo(+b.dataset.cue * H)));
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
    red: 'Yes. Glass slows red light the least, so it turns the least.',
    green: 'Green sits in the middle. Glass slows red light the least, so red turns the least.',
    violet: 'Violet turns the most. Glass slows red light the least, so red turns the least.',
  }, measured = (red, violet) => `On this table, red turns ${red}° and violet ${violet}°. We used stronger glass than your lab has, to spread the colours out.`, longest = `${replies.green} ${measured(35, 48)}`;
  function angles() {
    const b = traceBeams(lamp, { ...cur.prism, turn }), x = b.exits.find(e => e.out[0] && e.out[17]); if (!x) return '';
    const bend = d => round(Math.acos(clamp(b.dir[0] * d[0] + b.dir[1] * d[1], -1, 1)) * 180 / PI);
    return measured(bend(x.out[0].d), bend(x.out[17].d));
  }
  const prompt = $('#answer').textContent;
  function answer(colour, quiet) { app.answer = colour; $$('[data-colour]').forEach(b => b.setAttribute('aria-pressed', b.dataset.colour === colour)); $('#answer').textContent = colour ? `${replies[colour]} ${angles()}` : prompt; }
  $$('[data-colour]').forEach(b => b.addEventListener('click', () => answer(b.dataset.colour)));

  layout(); drawShares(); go(read(), true); requestAnimationFrame(step);
  // ---- behind the first view the other places are prepared, whatever a visitor reaches for first. Leaving or reloading has to wait for what is being prepared, so nothing is started that nobody may need.
  const begun = new Set([read()]), lanes = 3; let busy = 0;
  function begin(name) {
    if (app.plain || begun.has(name) || engine.has(name)) return; begun.add(name); busy++; warmed = false;
    (['aura', 'all'].includes(name) ? hung : Promise.resolve(true)).then(ok => ok && engine.ready(name)).then(ok => {
      busy--; if (!ok) { if (!app.plain && !engine.has(name)) plain(); return; }
      settled = []; follow(); tend();
      if (!busy) { warmed = true; slow = []; scale = sharpness(); engine.resize(W, H, scale); settled = []; } // preparing slows this page for a while, so its sharpness is judged again afterwards
    });
  }
  const likely = () => app.route === 'home' ? ['lumen', 'expenses', 'aura', 'studio', 'home'] : app.route === 'studio' ? ['expenses', 'aura', 'lumen', 'home', 'all'] : ['home', 'lumen', 'expenses', 'aura', 'studio', 'all']; // on Home the longest to prepare goes first, in the studio the order of its story; only a journey from one app to another needs them all together
  function tend() {
    if (held >= 0 || flight) return; // someone is waiting for one place, or on the way there
    for (const name of likely()) if (busy < lanes) begin(name);
  }
  const reach = event => { const a = event.target.closest?.('a[href]'), to = a && !a.target && routeOf(a.href); if (to && to !== app.route) begin(app.route === 'home' || engine.has(to) ? between(app.route, to) : to); };
  for (const type of ['pointerover', 'pointerdown', 'focusin']) addEventListener(type, reach, { passive: true });
  setInterval(() => { if (!document.hidden && !root.classList.contains('booting') && performance.now() - began > 1100) tend(); }, 400);
  window.table = { app, get scenes() { return scenes; }, get ready() { return likely().map(engine.has); }, get state() { return cur; }, get scale() { return scale; }, get idle() { return idle; }, engine };
}
