// What every page shares: the apps, the head, and the header with its menu.
import { readFileSync } from 'node:fs';
import { MARK } from './engine.js';

export const production = process.argv.includes('--stage-production'); // the live site is indexed; previews are not
export const PUBLIC = 'https://theglitchlabs.com/', velvettUrl = 'https://velvett.studio/', email = 'hello@theglitchlabs.com';
const mark = {
  android: '<path d="M22.018 13.298l-3.919 2.218-3.515-3.493 3.543-3.521 3.891 2.202a1.49 1.49 0 0 1 0 2.594zM1.337.924a1.486 1.486 0 0 0-.112.568v21.017c0 .217.045.419.124.6l11.155-11.087L1.337.924zm12.207 10.065l3.258-3.238L3.45.195a1.466 1.466 0 0 0-.946-.179l11.04 10.973zm0 2.067l-11 10.933c.298.036.612-.016.906-.183l13.324-7.54-3.23-3.21z"/>',
  ios: readFileSync(new URL('assets/apple.path', import.meta.url), 'utf8').trim(),
};
export const apps = {
  expenses: { name: 'Expenses', tag: 'Spending and bill splits', intro: 'Keep track of your own spending and the costs you share.',
    stores: [['android', 'Google Play', '', 'https://play.google.com/store/apps/details?id=com.glitchlabs.expenses'], ['ios', 'App Store', '', 'https://apps.apple.com/us/app/expenses-gl/id6795235758']],
    title: 'Beyond lunch', features: [['A private ledger', 'Works on your phone without an account. Sign in only to sync or share a group.'], ['A month at a glance', 'See how much went on food, travel and everything else.'], ['Shared balances', 'What friends owe you stays separate from what you spent.']],
    links: [['Support', 'support'], ['Privacy', 'privacy'], ['Delete account', 'delete-account']],
    install: 'You can start a personal ledger on your device without an account.' },
  aura: { name: 'AURA', tag: 'Birth charts and Tamil calendar', intro: 'Vedic birth charts, traditional compatibility and the Tamil calendar in one app.',
    stores: [['android', 'Google Play', 'Beta', 'https://play.google.com/store/apps/details?id=com.glitchlabs.aura'], ['ios', 'TestFlight', 'Beta', 'https://testflight.apple.com/join/xzZr5UCK']],
    note: 'Free beta. Detailed prediction reports are optional one-time purchases.',
    title: 'By the same Moon', features: [['Tamil calendar', 'Choose a date and place to find the tithi at sunrise.'], ['Birth charts', 'Read a Vedic chart from a birth date, time and place, and save it for later.'], ['Porutham', 'Explore the Tamil tradition of compatibility between two birth charts.']],
    links: [['Support', 'support'], ['Privacy', 'privacy'], ['Data controls', 'data-controls'], ['Terms of service', 'terms']],
    install: 'The beta is free. Detailed prediction reports are available as one-time purchases.' },
  lumen: { name: 'Lumen', tag: 'Quizzes for Grades 9–12', intro: 'Short NCERT-aligned quizzes for CBSE students in Grades 9–12.',
    stores: [['android', 'Google Play', 'Invite only', 'https://play.google.com/apps/testing/com.glitchlabs.lumen'], ['ios', 'TestFlight', 'Beta', 'https://testflight.apple.com/join/hsANVXa9']],
    note: 'The Android beta is for invited testers. The iOS beta is open on TestFlight.',
    title: 'Ten questions, no timer', features: [['Daily Spark', 'Ten free questions a day, with every answer explained. No sign-in.'], ['Review your answers', 'Go back through a quiz and see which ideas you can explain yourself.'], ['Return to a chapter', 'With Lumen Pro, practise the available chapters for Grades 9–12.']],
    links: [['Support', 'support'], ['Privacy', 'privacy'], ['Terms of service', 'terms'], ['Data controls', 'data-controls'], ['Delete account', 'delete-account']],
    install: 'Google Play requires an invitation. Use the Google account we invited. On iPhone, join the beta through TestFlight.' },
};
const dots = `<svg class="mark" viewBox="-102 -102 204 204" aria-hidden="true">${MARK.map(([x, y, r]) => `<circle cx="${+(x * 100).toFixed(1)}" cy="${+(y * 100).toFixed(1)}" r="${+(r * 106).toFixed(1)}"/>`).join('')}</svg>`;
// The logo again, large, for the first moment of the home page. Each dot is an element of its own, so the browser can keep it moving while the table is being prepared.
export const dawn = `<div class="dawn" aria-hidden="true"><div class="lamp">${MARK.map(([x, y, r]) => { const X = x / 1.02, Y = y / 1.02, R = r * 1.06 / 1.02; return `<i data-x="${X.toFixed(3)}" data-y="${Y.toFixed(3)}" style="left:${(50 + X * 50 - R * 50).toFixed(2)}%;top:${(50 + Y * 50 - R * 50).toFixed(2)}%;width:${(R * 100).toFixed(2)}%;--far:${Math.hypot(x, y).toFixed(2)}"></i>`; }).join('')}</div><span class="word">gLitCh<small>Labs</small></span></div>`;
export const icon = (root, id, size = 64) => `<img class="icon" src="${root}assets/${id}.webp" width="${size}" height="${size}" alt="">`;
export const store = ([platform, label, status, href]) => `<a href="${href}"><svg viewBox="${platform === 'ios' ? '2 2.5 20 20' : '0 0 24 24'}" aria-hidden="true">${mark[platform]}</svg><span>${label}${status ? ` <small>${status}</small>` : ''}</span></a>`;
export const stores = a => `<ul class="stores">${a.stores.map(s => `<li>${store(s)}</li>`).join('')}</ul>`;
export const named = (id, name = apps[id].name) => `<span data-type="${id}">${name}<i>.</i></span>`;
export const velvett = (root, words, wrap = x => x) => `<a class="velvett" href="${velvettUrl}">${wrap(`<img src="${root}assets/velvett.svg" width="96" height="28" alt="Velvett">`)}<span>${words}</span></a>`;
const text = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

const shares = {
  studio: ['The Expenses, AURA and Lumen icons on draped black satin. gLitCh Labs: Small by choice. Thoughtful by nature.'],
  expenses: ['Expenses by gLitCh Labs. A black leather ledger carries the Expenses mark in brushed bronze.'],
  aura: ['AURA by gLitCh Labs. The Moon hangs over a gold dial of thirty lunar days.'],
  lumen: ['Lumen by gLitCh Labs. A glass prism spreads a beam of white light across the pages of an open book.'],
};
// What a page needs for its first moment: the letters of its name and the still picture of its table.
const letters = { home: ['cormorant-garamond-medium-latin'], expenses: ['manrope-semibold', 'manrope-medium'], aura: ['cormorant-garamond-medium-latin'], lumen: ['outfit-medium', 'manrope-medium'], studio: ['cormorant-garamond-medium-italic-latin'] };
const sizes = [['', 'min-aspect-ratio: 82/100'], ['-tall', 'max-aspect-ratio: 8199/10000']];
const first = (root, place) => letters[place].map(f => `\n  <link rel="preload" href="${root}assets/fonts/${f}.woff2" as="font" type="font/woff2" crossorigin>`).join('')
  + ['first/' + place, ...place === 'home' ? ['satin'] : []].flatMap(name => sizes.map(([size, media]) => `\n  <link rel="preload" href="${root}assets/${name}${size}.webp" as="image" media="(${media})">`)).join('')
  + ['engine', 'shaders', 'scenes', 'moon'].map(f => `\n  <link rel="modulepreload" href="${root}${f}.js">`).join(''); // the table's own files, asked for together rather than one after another
// place: whose colours the page wears. live: whether it opens on the table.
export function page({ path, place, title, description, main, live = false, head = '', skip = ['#main', 'Skip to content'] }) {
  // A host serves 404.html at whatever address was asked for, so on the live site its links start from the root.
  const root = path === '404.html' && production ? '/' : '../'.repeat(path.split('/').length - 1) || './', share = place in apps ? place : 'studio';
  const address = new URL(path.replace(/index\.html$/, ''), PUBLIC).href, image = `${PUBLIC}assets/share/${share}.jpg`, hidden = !production || path === '404.html' || path === 'expenses/invite.html';
  const theme = { home: '#0a0a0b', studio: '#0a0a0b', expenses: '#150e09', aura: '#150a10', lumen: '#12060c' }[place], here = href => href === path.replace(/index\.html$/, '') ? ' aria-current="page"' : '';
  return `<!doctype html>
<html lang="en" data-route="${place}"${live ? '' : ' class="still"'}>
<head>
  <meta charset="utf-8">${path === 'expenses/invite.html' ? '\n  <meta name="referrer" content="no-referrer">' : ''}
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${text(title)}</title>
  <meta name="description" content="${text(description)}">
  <meta name="robots" content="${hidden ? 'noindex,nofollow' : 'index,follow'}">
  <meta name="theme-color" content="${theme}">
  <link rel="canonical" href="${address}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="gLitCh Labs">
  <meta property="og:title" content="${text(title)}">
  <meta property="og:description" content="${text(description)}">
  <meta property="og:url" content="${address}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${text(shares[share][0])}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${text(title)}">
  <meta name="twitter:description" content="${text(description)}">
  <meta name="twitter:image" content="${image}">
  <meta name="twitter:image:alt" content="${text(shares[share][0])}">
  <link rel="icon" href="${root}assets/studio-favicon.ico">
  <link rel="apple-touch-icon" href="${root}assets/touch-icon.png">
  <link rel="manifest" href="${root}site.webmanifest">
  <script>addEventListener('error', ({ target: t }) => { try { const file = t.src || t.href; if ((t.tagName === 'SCRIPT' || t.rel === 'stylesheet') && navigator.onLine && sessionStorage.getItem('renewed') !== file) { sessionStorage.setItem('renewed', file); location.reload(); } } catch {} }, true); // a page kept from before a release asks for files that have gone: fetch it afresh, once</script>
  <link rel="preload" href="${root}assets/fonts/dm-sans-regular.woff2" as="font" type="font/woff2" crossorigin>${live ? first(root, place) : ''}
  <link rel="stylesheet" href="${root}style.css">${live ? '' : `\n  <link rel="stylesheet" href="${root}pages.css">`}
  <script>${live ? `{ const page = document.documentElement; page.classList.add('js', 'booting'${place === 'home' ? '' : ", 'live'"}); history.scrollRestoration = 'manual';${place === 'home' ? " { let seen; try { seen = sessionStorage.getItem('opened') && performance.getEntriesByType('navigation')[0]?.type !== 'reload'; } catch {} if (!seen && !location.hash) page.classList.add('opening'); }" : ''} addEventListener('error', event => { if (page.classList.contains('booting') && !['IMG', 'LINK'].includes(event.target.tagName) && !/opening\./.test(event.target.src)) page.classList.remove('booting', 'live', 'opening'); }, true); }` : `document.documentElement.classList.add('js')`}</script>
  ${place === 'home' ? `<script defer src="${root}opening.js"></script>\n  ` : ''}<script defer src="${root}menu.js"></script>${live ? `\n  <script type="module" src="${root}app.js"></script>` : ''}${head.replaceAll('@root/', root)}
</head>
<body data-route="${place}">
<a class="skip" href="${skip[0]}">${skip[1]}</a>${live ? '\n<canvas id="table" aria-hidden="true"></canvas>' : ''}
<header>
  <button id="open-menu" type="button" aria-haspopup="dialog"><i aria-hidden="true"></i>Menu</button>
  <a class="brand" href="${root}" aria-label="gLitCh Labs, home">${dots}<span aria-hidden="true">gLitCh<small>Labs</small></span></a>
  <a class="aside" href="${root}about.html"${here('about.html')}>Studio</a>
  <dialog id="menu" aria-label="Menu"><button id="close-menu" type="button">Close</button>
    <nav aria-label="Main">${Object.entries(apps).map(([id, a]) => `<a href="${root}${id}/"${here(id + '/')}>${icon(root, id, 56)}<span data-type="${id}">${a.name}</span></a>`).join('')}<a href="${root}about.html"${here('about.html')}>${icon(root, 'studio', 56)}<span data-type="studio">Studio</span></a></nav>
    <p>${velvett(root, 'Invitations and personal wishes')}<a class="mail" href="mailto:${email}">${email}</a></p></dialog>
</header>
${main.replaceAll('@root/', root)}
</body>
</html>
`;
}
