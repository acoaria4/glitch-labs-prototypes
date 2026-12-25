// Writes index.html from the copy below. Run: node v6-c/build.mjs
import { writeFile } from 'node:fs/promises';
import { MARK } from './engine.js';
const site = 'https://theglitchlabs.com/';
const mark = {
  android: '<path d="M22.018 13.298l-3.919 2.218-3.515-3.493 3.543-3.521 3.891 2.202a1.49 1.49 0 0 1 0 2.594zM1.337.924a1.486 1.486 0 0 0-.112.568v21.017c0 .217.045.419.124.6l11.155-11.087L1.337.924zm12.207 10.065l3.258-3.238L3.45.195a1.466 1.466 0 0 0-.946-.179l11.04 10.973zm0 2.067l-11 10.933c.298.036.612-.016.906-.183l13.324-7.54-3.23-3.21z"/>',
  ios: '@@APPLE@@',
};
const apps = {
  expenses: { name: 'Expenses', next: 'aura', object: 'ledger', tag: 'Spending and bill splits', intro: 'Keep track of your own spending and the costs you share.',
    stores: [['android', 'Google Play', '', 'https://play.google.com/store/apps/details?id=com.glitchlabs.expenses'], ['ios', 'App Store', '', 'https://apps.apple.com/us/app/expenses-gl/id6795235758']],
    note: 'Available on Android and iOS.',
    title: 'Beyond lunch', features: [['A private ledger', 'Your personal ledger works on your phone without an account. Sign in when you want to sync across devices or share a group.'], ['A month at a glance', 'Give each purchase an amount and a category. Insights shows how much went on food, travel and everything else.'], ['Shared balances', 'What friends owe you stays in the group balance, separate from what you spent.']],
    links: [['Support', 'support'], ['Privacy', 'privacy'], ['Delete account', 'delete-account']] },
  aura: { name: 'AURA', next: 'lumen', object: 'Moon', tag: 'Birth charts and Tamil calendar', intro: 'Vedic birth charts, traditional compatibility and the Tamil calendar in one app.',
    stores: [['android', 'Google Play', 'Beta', 'https://play.google.com/store/apps/details?id=com.glitchlabs.aura'], ['ios', 'TestFlight', 'Beta', 'https://testflight.apple.com/join/xzZr5UCK']],
    note: 'Free beta on Android and iOS. Detailed prediction reports are optional one-time purchases.',
    title: 'By the same Moon', features: [['Tamil calendar', 'Choose a date and place to find the tithi at sunrise.'], ['Birth charts', 'Enter a birth date, time and place to read a Vedic chart. Save the profile and come back to it without entering those details again.'], ['Porutham', 'Choose two birth charts to explore the Tamil tradition of reading compatibility between partners.']],
    links: [['Support', 'support'], ['Privacy', 'privacy'], ['Data controls', 'data-controls'], ['Terms of service', 'terms']] },
  lumen: { name: 'Lumen', next: 'expenses', object: 'prism', tag: 'Quizzes for Grades 9–12', intro: 'Short NCERT-aligned quizzes for CBSE students in Grades 9–12.',
    stores: [['android', 'Google Play', 'Invite only', 'https://play.google.com/apps/testing/com.glitchlabs.lumen'], ['ios', 'TestFlight', 'Beta', 'https://testflight.apple.com/join/hsANVXa9']],
    note: 'The Android closed beta is for invited testers. Join the iOS beta through TestFlight.',
    title: 'Ten questions, no timer', features: [['Daily Spark', 'Ten free questions a day from across your grade. No sign-in, and every answer is explained.'], ['Review your answers', 'Was that a lucky guess? Go back through the quiz and see which ideas you can explain in your own words.'], ['Return to a chapter', 'With Lumen Pro, pick a subject and chapter from the available material for Grades 9–12. Quiz history, XP and streaks keep track of your practice.']],
    links: [['Support', 'support'], ['Privacy', 'privacy'], ['Terms of use', 'terms'], ['Data controls', 'data-controls'], ['Delete account', 'delete-account']] },
};
const dots = `<svg class="mark" viewBox="-102 -102 204 204" aria-hidden="true">${MARK.map(([x, y, r]) => `<circle cx="${+(x * 100).toFixed(1)}" cy="${+(y * 100).toFixed(1)}" r="${+(r * 106).toFixed(1)}"/>`).join('')}</svg>`;
const icon = (id, size = 64) => `<img class="icon" src="assets/${id}.webp" width="${size}" height="${size}" alt="">`;
const stores = a => `<ul class="stores">${a.stores.map(([p, label, status, href]) => `<li><a href="${href}"><svg viewBox="${p === 'ios' ? '2 2.5 20 20' : '0 0 24 24'}" aria-hidden="true">${mark[p]}</svg><span>${label}${status ? ` <small>${status}</small>` : ''}</span></a></li>`).join('')}</ul>`;
const beat = {
  expenses: `
      <section class="panel" data-beat="1"><h3 class="cast flat">Lunch for the table</h3>
        <p>You picked up the bill: <strong>₹180</strong>. That’s what you paid. It isn’t what lunch cost you.</p></section>
      <section class="panel" data-beat="2"><h3 class="cast flat">Cut it fairly</h3>
        <div class="stepper" role="group" aria-label="People sharing lunch"><button type="button" data-share="-1" aria-label="One fewer person">−</button><output id="people">3 people</output><button type="button" data-share="1" aria-label="One more person">+</button></div>
        <p id="split" aria-live="polite">You spent <strong>₹60</strong>. Your friends owe you <strong>₹120</strong>, and Expenses keeps the two apart.</p></section>
      <div class="shares" aria-hidden="true"></div>`,
  aura: `
      <section class="panel" data-beat="1"><h3 class="cast">Thirty lunar days</h3>
        <p class="reading"><strong id="tithi">Amavasya</strong><span id="phase">New moon, 0% lit</span></p>
        <label class="slider"><span>Lunar day <output id="day">1</output> of 30</span><input id="lunar" type="range" min="0" max="360" step="1" value="0"></label>
        <button type="button" class="quiet" id="tonight">Show tonight’s Moon</button></section>`,
  lumen: `
      <section class="panel" data-beat="1"><h3 class="cast" id="question">Which colour bends least?</h3>
        <div class="choices" role="group" aria-labelledby="question"><button type="button" data-colour="red">Red</button><button type="button" data-colour="green">Green</button><button type="button" data-colour="violet">Violet</button></div>
        <p id="answer" aria-live="polite">White light goes in on one side. Look at where each colour comes out, then pick one.</p></section>
      <div class="rays" aria-hidden="true"><span>Red</span><span>Violet</span></div>`,
};
const chapter = ([id, a]) => `
  <article class="chapter" id="${id}" data-route="${id}" aria-labelledby="${id}-name">
    <div class="track"><div class="stage">
      <section class="panel" data-beat="0">${icon(id, 88)}<h2 class="cast${id === 'expenses' ? ' flat' : ''}" id="${id}-name" tabindex="-1">${a.name}${id === 'expenses' ? '<i>.</i>' : ''}</h2>
        <p class="lead">${a.intro}</p>${stores(a)}${id === 'aura' ? '\n        <p class="tonight" hidden>Lit as it is right now: <span></span></p>' : ''}${id === 'expenses' ? '\n        <button type="button" class="quiet cue" data-cue="1.2">Split a ₹180 lunch</button>' : ''}</section>${beat[id]}
    </div></div>
    <section class="more"><h3>${a.title}</h3>
      <dl>${a.features.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>
      <div class="get">${icon(id, 96)}<div><p>${a.note}</p>${stores(a)}</div></div>
      <footer><nav aria-label="${a.name} help and policies">${a.links.map(([t, f]) => `<a href="${site}${id}/${f}.html">${t}</a>`).join('')}</nav>
        <a class="next" href="#${a.next}">${icon(a.next, 56)}<em>Pick up the ${apps[a.next].object}</em><span data-type="${a.next}">${apps[a.next].name}</span></a></footer>
    </section>
  </article>`;
// The studio's story: one everyday question for each app.
const questions = [
  ['expenses', 'What did lunch cost me?', 'You picked up the bill for the whole table. We keep your share separate from what your friends owe you.'],
  ['aura', 'Which day of the Moon is it?', 'The Tamil calendar follows the Moon. Give AURA a date and a place, and it finds the lunar day at sunrise.'],
  ['lumen', 'Was that a lucky guess?', 'We explain every answer, even the ones you got right, so you can check your reasoning while the question is fresh.'],
];
const description = 'gLitCh Labs is a small studio. We make Expenses, AURA and Lumen, three apps that each began with an everyday question.';
await writeFile(new URL('index.html', import.meta.url), `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>gLitCh Labs · Small by choice. Thoughtful by nature.</title>
  <meta name="description" content="${description}">
  <meta name="robots" content="noindex,nofollow">
  <meta name="theme-color" content="#0a0a0b">
  <meta property="og:type" content="website">
  <meta property="og:title" content="gLitCh Labs · Small by choice. Thoughtful by nature.">
  <meta property="og:description" content="${description}">
  <link rel="icon" href="assets/studio-favicon.ico">
  <link rel="preload" href="assets/fonts/dm-sans-regular.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="style.css">
  <script>document.documentElement.classList.add('js')</script>
  <script type="module" src="app.js"></script>
</head>
<body data-route="home">
<a class="skip" href="#expenses">Skip to the apps</a>
<canvas id="table" aria-hidden="true"></canvas>
<header>
  <button id="open-menu" type="button" aria-haspopup="dialog"><i aria-hidden="true"></i>Menu</button>
  <a class="brand" href="#home" aria-label="gLitCh Labs, home">${dots}<span aria-hidden="true">gLitCh<small>Labs</small></span></a>
  <a class="aside" href="#studio">Studio</a>
  <dialog id="menu" aria-label="Menu"><button id="close-menu" type="button">Close</button>
    <nav aria-label="Main">${Object.entries(apps).map(([id, a]) => `<a href="#${id}">${icon(id, 56)}<span data-type="${id}">${a.name}</span></a>`).join('')}<a href="#studio">${icon('studio', 56)}<span data-type="studio">Studio</span></a></nav>
    <p><a class="velvett" href="https://velvett.studio/"><img src="assets/velvett.svg" width="96" height="28" alt="Velvett"><span>Invitations and personal wishes</span></a><a class="mail" href="mailto:glitchlabsio@gmail.com">glitchlabsio@gmail.com</a></p></dialog>
</header>
<main>
  <section class="home" id="home" data-route="home">
    <h1>Small by choice. <i>Thoughtful by nature.</i></h1>
    <ul class="objects">${Object.entries(apps).map(([id, a]) => `<li><a href="#${id}">${icon(id, 96)}<span><b data-type="${id}">${a.name}<i>.</i></b> <em>${a.tag}</em></span></a></li>`).join('')}</ul>
    <a class="velvett" href="https://velvett.studio/"><img src="assets/velvett.svg" width="96" height="28" alt="Velvett"><span>Create an invitation or send a wish</span></a>
  </section>${Object.entries(apps).map(chapter).join('')}
  <article class="chapter" id="studio" data-route="studio" aria-labelledby="studio-name">
    <div class="track"><div class="stage">
      <section class="panel" data-beat="0">${icon('studio', 88)}<h2 class="cast flat" id="studio-name" tabindex="-1">We start with an everyday <b>question.</b></h2>
        <p class="lead">A good answer gives us a reason to build.</p></section>${questions.map(([id, q, text], i) => `
      <section class="panel" data-beat="${i + 1}" data-type="${id}">${icon(id, 88)}<h3 class="cast flat">${q}</h3>
        <p>${text}</p><p><a class="open" href="#${id}">Open ${apps[id].name}</a></p></section>`).join('')}
    </div></div>
    <section class="more"><h3>What we leave out</h3>
      <dl><div><dt>The timer</dt><dd>Lumen’s Daily Spark gives you time to think through a tricky question.</dd></div><div><dt>The sign-in screen</dt><dd>You can start a personal ledger in Expenses without an account.</dd></div><div><dt>The same form twice</dt><dd>Save a birth chart in AURA and come back to it without entering your details again.</dd></div></dl>
      <div class="letter"><h4>What would I write by hand?</h4><p>We made room for a letter in a Velvett wish. Pair your words with a photo of a moment only the two of you remember.</p><a class="velvett" href="https://velvett.studio/"><img src="assets/velvett.svg" width="96" height="28" alt="Velvett"><span>Invitations and personal wishes</span></a></div>
      <div class="letter"><h4>Say hello.</h4><p>Questions, feedback, or a collaboration in mind? Write to us and we’ll get back when we can.</p><a class="mail" href="mailto:glitchlabsio@gmail.com">glitchlabsio@gmail.com</a></div>
      <footer><nav aria-label="Studio links"><a href="${site}contact.html">Help with an app</a><a href="https://github.com/acoaria4/gLitCh-Labs-Releases">GitHub</a></nav><a class="next" href="#home">${icon('studio', 56)}<em>Back to</em><span data-type="studio">the beginning</span></a></footer>
    </section>
  </article>
</main>
</body>
</html>
`.replaceAll('@@APPLE@@', (await import('node:fs')).readFileSync(new URL('assets/apple.path', import.meta.url), 'utf8').trim()));
