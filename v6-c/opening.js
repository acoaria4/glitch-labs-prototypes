// The first moment of the home page: the studio's dots light from the middle outwards as the page's pieces arrive, and answer a pointer or a finger meanwhile.
// When the table is ready the logo flies to its place in the header and each app's name to its icon. Nothing waits for this file, and the page works without it.
{
  const root = document.documentElement, lamp = document.querySelector('.dawn .lamp'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (lamp && root.classList.contains('opening')) {
    const dots = [...lamp.children].map(el => ({ el, x: +el.dataset.x, y: +el.dataset.y, now: 0 })).sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
    const STEPS = 7, EASE = 'cubic-bezier(.62, 0, .18, 1)'; let done = 0, waves = [], at = null, running = false, over = false;
    const light = n => dots.forEach((d, i) => { if (i < n) d.el.classList.add('lit'); });
    const near = event => { const r = lamp.getBoundingClientRect(); return [(event.clientX - r.left) / r.width * 2 - 1, (event.clientY - r.top) / r.height * 2 - 1]; };
    const play = time => {
      let busy = false; waves = waves.filter(w => time - w.t < 1300);
      for (const d of dots) {
        let to = at && !over ? Math.exp(-((d.x - at[0]) ** 2 + (d.y - at[1]) ** 2) / .07) : 0;
        for (const w of waves) { const t = (time - w.t) / 1000; to = Math.max(to, Math.exp(-(((Math.hypot(d.x - w.x, d.y - w.y) - t * 2.1) / .17) ** 2)) * (1 - t / 1.3)); }
        d.now += (to - d.now) * .24; if (d.now > .004) busy = true; else d.now = 0;
        d.el.style.scale = d.now ? 1 + d.now * .85 : ''; d.el.style.setProperty('--near', d.now.toFixed(3));
      }
      if (busy || waves.length || at && !over) requestAnimationFrame(play); else running = false;
    };
    const wake = () => { if (!running && !calm) { running = true; requestAnimationFrame(play); } };
    const move = event => { at = near(event); wake(); }, press = event => { const [x, y] = near(event); waves.push({ x, y, t: performance.now() }); at = [x, y]; wake(); }, leave = event => { if (event.pointerType !== 'mouse' || event.type === 'pointerleave') at = null; };
    const heard = [['pointermove', move], ['pointerdown', press], ['pointerup', leave], ['pointercancel', leave]]; heard.forEach(([type, f]) => addEventListener(type, f, { passive: true }));
    root.addEventListener('pointerleave', leave);

    setTimeout(() => { if (!done) root.classList.remove('booting', 'opening'); }, 20000); // the table's own files never came: the ordinary page instead

    window.opening = {
      step() { done = Math.min(done + 1, STEPS); light(Math.ceil(dots.length * .84 * done / STEPS)); }, // the last ring waits for the table itself
      // Called in the frame the table is ready. show() swaps the page over; everything is measured on both sides of it, so nothing is seen to jump. Returns whether the opening was seen at all.
      arrive(show) {
        over = true; heard.forEach(([type, f]) => removeEventListener(type, f)); try { sessionStorage.setItem('opened', '1'); } catch { /* private windows may refuse */ }
        const names = [...document.querySelectorAll('.objects b')], word = document.querySelector('.dawn .word'), box = el => el.getBoundingClientRect(), end = () => root.classList.remove('opening');
        if (performance.now() < 500 || document.hidden) { end(); show(); return false; }
        const from = names.map(box); light(dots.length); root.classList.add('risen'); show();
        const put = (a, how) => `translate(${a.left - how.left}px, ${a.top - how.top}px) scale(${a.width / how.width})`, fly = (el, a, b, how, duration, delay = 0) => el.animate([{ transform: put(a, how) }, { transform: put(b, how) }], { duration, delay, easing: EASE, fill: 'both' });
        if (calm) { setTimeout(end, 250); return false; }
        const mark = document.querySelector('.brand .mark'), name = document.querySelector('.brand span'), l = box(lamp), w = box(word);
        Promise.all([fly(lamp, l, box(mark), l, 780).finished, fly(word, w, box(name), w, 820, 60).finished]).then(end, end); // the dots go first, clear of the word
        const across = innerWidth / innerHeight < .82; // down a phone's page the names would cross each other's icons, so there they fade from one place to the other
        names.forEach((el, i) => {
          const to = box(el), start = put(from[i], to);
          const run = across ? el.animate([{ transform: start, opacity: 1 }, { transform: start, opacity: 0, offset: .3 }, { transform: 'none', opacity: 0, offset: .301 }, { transform: 'none', opacity: 0, offset: .5 }, { transform: 'none', opacity: 1 }], { duration: 1150, delay: i * 70, fill: 'both' }) : fly(el, from[i], to, to, 950);
          run.finished.then(a => a.cancel(), () => {});
        });
        return true;
      },
    };
  }
}
