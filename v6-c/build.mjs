// Writes every page of the site from the copy here, in shell.mjs and in documents.mjs.
//   node v6-c/build.mjs                      refresh the preview pages in place
//   node v6-c/build.mjs --check              fail if a page is out of date
//   node v6-c/build.mjs --stage-production   write the live site to a new folder in .cache
import { cp, mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { apps, email, icon, named, page, production, PUBLIC, stores, velvett } from './shell.mjs';
import { documents } from './documents.mjs';

const root = '@root/'; // each page swaps this for its own way back to the top folder
const beat = {
  expenses: `
      <section class="panel" data-beat="1">@sign@<h2 class="cast">Lunch for the table</h2>
        <p>You picked up the bill: <strong>₹180</strong>. That’s what you paid. It isn’t what lunch cost you.</p></section>
      <section class="panel" data-beat="2">@sign@<h2 class="cast">Cut it fairly</h2>
        <div class="stepper" role="group" aria-label="People sharing lunch"><button type="button" data-share="-1" aria-label="One fewer person">−</button><output id="people">3 people</output><button type="button" data-share="1" aria-label="One more person">+</button></div>
        <p id="split" aria-live="polite">You spent <strong>₹60</strong>. Your friends owe you <strong>₹120</strong>, and Expenses keeps the two apart.</p></section>
      <div class="shares" aria-hidden="true"></div>`,
  aura: `
      <section class="panel" data-beat="1">@sign@<h2 class="cast">Thirty lunar days</h2>
        <p class="reading"><strong id="tithi">Amavasya</strong><span id="phase">New moon, 0% lit</span></p>
        <label class="slider"><span>Lunar day <output id="day">1</output> of 30</span><input id="lunar" type="range" min="0" max="360" step="1" value="0"></label>
        <button type="button" class="quiet" id="tonight">Show tonight’s Moon</button></section>`,
  lumen: `
      <section class="panel" data-beat="1">@sign@<h2 class="cast" id="question">Which colour bends least?</h2>
        <div class="choices" role="group" aria-labelledby="question"><button type="button" data-colour="red">Red</button><button type="button" data-colour="green">Green</button><button type="button" data-colour="violet">Violet</button></div>
        <p id="answer" aria-live="polite">White light goes in on one side. Look at where each colour comes out, then pick one.</p></section>
      <div class="rays" aria-hidden="true"><span>Red</span><span>Violet</span></div>`,
};
// In every step of a story the app's name stays in view.
const sign = id => `<p class="sign">${icon(root, id, 32)}${named(id)}</p>`;
const chapter = id => { const a = apps[id]; return `<main id="main" tabindex="-1">
  <article class="chapter" id="${id}" data-route="${id}" aria-labelledby="${id}-name">
    <div class="track"><div class="stage">
      <section class="panel" data-beat="0" id="product-title" data-mark>${icon(root, id, 88)}<h1 class="cast" id="${id}-name" tabindex="-1">${a.name}<i>.</i></h1>
        <p class="lead">${a.intro}</p>${stores(a)}${id === 'aura' ? '\n        <p class="tonight" hidden>Lit as it is right now: <span></span></p>' : ''}${id === 'expenses' ? '\n        <button type="button" class="quiet cue" data-cue="1">Split a ₹180 lunch</button>' : ''}</section>${beat[id].replaceAll('@sign@', sign(id))}
    </div></div>
    <section class="more"><h2>${a.title}</h2>
      <dl id="details" data-mark>${a.features.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>
      <div class="get" id="download" data-mark>${stores(a)}${a.note ? `<p>${a.note}</p>` : ''}</div>
      <footer><nav aria-label="${a.name} help and policies">${a.links.map(([t, f]) => `<a href="${root}${id}/${f}.html">${t}</a>`).join('')}</nav><a class="all" href="${root}">All apps</a></footer>
    </section>
  </article>
</main>`; };
// The studio's story: one everyday question for each app. The numbered marks are bookmarks from the earlier site.
const questions = [
  ['expenses', 'topic-2', 'What did lunch cost me?', 'You picked up the bill for the whole table. We keep your share separate from what your friends owe you.'],
  ['aura', 'month', 'Which day of the Moon is it?', 'The Tamil calendar follows the Moon. Give AURA a date and a place, and it finds the lunar day at sunrise.'],
  ['lumen', 'topic-3', 'Was that a lucky guess?', 'We explain every answer, even the ones you got right, so you can check your reasoning while the question is fresh.'],
];
const studio = `<main id="main" tabindex="-1">
  <article class="chapter" id="studio" data-route="studio" aria-labelledby="studio-name">
    <div class="track"><div class="stage">
      <section class="panel" data-beat="0" id="content" data-mark>${icon(root, 'studio', 88)}<h1 class="cast" id="studio-name" tabindex="-1">We start with an everyday <b>question.</b></h1>
        <p class="lead">A good answer gives us a reason to build.</p></section>${questions.map(([id, bookmark, q, text], i) => `
      <section class="panel" data-beat="${i + 1}" data-type="${id}" id="${bookmark}" data-mark>${icon(root, id, 88)}<h2 class="cast">${q}</h2>
        <p>${text}</p><p><a class="open" href="${root}${id}/">Open ${apps[id].name}</a></p></section>`).join('')}
    </div></div>
    <section class="more"><h2>What we leave out</h2>
      <dl id="topic-7" data-mark><div id="topic-1" data-mark><dt>The timer</dt><dd>Lumen’s Daily Spark gives you time to think through a tricky question.</dd></div><div id="topic-4" data-mark><dt>The sign-in screen</dt><dd>You can start a personal ledger in Expenses without an account.</dd></div><div id="topic-5" data-mark><dt>The same form twice</dt><dd>Save a birth chart in AURA and come back to it without entering your details again.</dd></div></dl>
      <div class="letters"><div class="letter" id="topic-6" data-mark><h3>What would I write by hand?</h3><p>We made room for a letter in a Velvett wish. Pair your words with a photo of a moment only the two of you remember.</p>${velvett(root, 'Invitations and personal wishes')}</div>
      <div class="letter"><h3>Say hello.</h3><p>Questions, feedback, or a collaboration in mind? Write to us and we’ll get back when we can.</p><a class="mail" href="mailto:${email}">${email}</a></div></div>
      <footer><nav aria-label="Studio links"><a href="${root}contact.html">Contact and help</a><a href="https://github.com/acoaria4/gLitCh-Labs-Releases">GitHub</a></nav><a class="all" href="${root}">All apps</a></footer>
    </section>
  </article>
</main>`;
// On the opening, the old one-page addresses (#aura and the rest) still have something to point at.
const home = `<main id="main" tabindex="-1">
  <section class="home" id="home" data-route="home">
    <h1>Small by choice. <i>Thoughtful by nature.</i></h1>
    <ul class="objects">${Object.entries(apps).map(([id, a]) => `<li id="${id}" data-mark><a href="${root}${id}/">${icon(root, id, 96)}<span><b data-type="${id}">${a.name}<i>.</i></b> <em>${a.tag}</em></span></a></li>`).join('')}</ul>
    ${velvett(root, 'Create an invitation or send a wish', mark => `<i class="nap" id="studio" data-mark>${mark}</i>`)}
  </section>
</main>`;
const about = 'gLitCh Labs is a small studio. We make Expenses, AURA and Lumen, three apps that each began with an everyday question.';
const identity = JSON.stringify({ '@context': 'https://schema.org', '@graph': [
  { '@type': 'Organization', '@id': PUBLIC + '#organization', name: 'gLitCh Labs', url: PUBLIC },
  { '@type': 'WebSite', '@id': PUBLIC + '#website', name: 'gLitCh Labs', url: PUBLIC, description: about, inLanguage: 'en', publisher: { '@id': PUBLIC + '#organization' } }] });
const files = new Map([
  ['index.html', page({ path: 'index.html', place: 'home', live: true, title: 'gLitCh Labs · Small by choice. Thoughtful by nature.', description: about, main: home, skip: ['#main', 'Skip to the apps'],
    head: `\n  <link rel="preload" href="@root/assets/satin.webp" as="image" media="(min-aspect-ratio: 82/100)">\n  <link rel="preload" href="@root/assets/satin-tall.webp" as="image" media="(max-aspect-ratio: 81.99/100)">\n  <script type="application/ld+json">${identity}</script>` })],
  ...Object.entries(apps).map(([id, a]) => [`${id}/index.html`, page({ path: `${id}/index.html`, place: id, live: true, title: `${a.name} · ${a.tag} · gLitCh Labs`, description: a.intro, main: chapter(id) })]),
  ['about.html', page({ path: 'about.html', place: 'studio', live: true, title: 'The studio · gLitCh Labs', description: 'Meet gLitCh Labs and see how everyday questions shape Expenses, AURA, Lumen and Velvett.', main: studio })],
  ...await documents(),
]);

const here = new URL('./', import.meta.url), check = process.argv.includes('--check'); let out = here;
if (production) {
  const cache = new URL('../.cache/', here); await mkdir(cache, { recursive: true });
  out = new URL(pathToFileURL(await mkdtemp(fileURLToPath(new URL('v6-rehearsal-', cache)))).href + '/');
  for (const entry of await readdir(here, { withFileTypes: true })) if (entry.name === 'assets' || /\.(js|css)$/.test(entry.name) || ['CNAME', '.nojekyll', 'googleb368479d645c4aab.html'].includes(entry.name)) await cp(new URL(entry.name, here), new URL(entry.name, out), { recursive: entry.isDirectory() });
  const listed = [...files].filter(([, html]) => html.includes('content="index,follow"')).map(([path]) => PUBLIC + path.replace(/index\.html$/, ''));
  files.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed.map(url => `  <url><loc>${url}</loc></url>`).join('\n')}\n</urlset>\n`);
  files.set('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${PUBLIC}sitemap.xml\n`);
}
for (const [path, html] of files) {
  const file = new URL(path, out);
  if (check) { if ((await readFile(file, 'utf8').catch(() => '')).replaceAll('\r\n', '\n') !== html) throw new Error(`Run node v6-c/build.mjs: ${path} is out of date`); }
  else { await mkdir(new URL('./', file), { recursive: true }); await writeFile(file, html); }
}
console.log(`${check ? 'Checked' : 'Wrote'} ${files.size} files in ${fileURLToPath(out)}`);
