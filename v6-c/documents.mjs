// The quiet pages: help, policies, install, contact, and the page for a wrong address.
// The words of every help and policy page come unchanged from scripts/v5-content.
import { readFile } from 'node:fs/promises';
import { apps, email, icon, named, page, store } from './shell.mjs';

const root = '@root/';
const summaries = { // for search results and shared links
  'expenses/support': 'Get help with Expenses backups, group invitations, business sync, invoices, payments and moving to a new phone.',
  'expenses/privacy': 'Learn what Expenses stores on your device and in Supabase, who can see group details, how Business sync works and how to delete your data.',
  'expenses/delete-account': 'Delete your Expenses account in Settings or request deletion without the app. See what happens to your businesses, groups and saved files.',
  'expenses/invite': 'Join a shared group in Expenses with the invited phone number, install the app or get help with your invitation.',
  'aura/support': 'Check the birth details and location used in an AURA chart, manage saved profiles or ask for help with a purchased report.',
  'aura/privacy': 'Learn how AURA uses birth details to calculate charts, where it stores profiles and how to control optional cloud backups.',
  'aura/data-controls': 'Export or import AURA horoscopes, manage cloud backups, clear the local cache or request account deletion.',
  'aura/terms': 'Read the terms for using AURA, entering birth details and buying detailed prediction reports, including help with payment or delivery.',
  'lumen/support': 'Report an error in a Lumen quiz, get help with Daily Spark or find out how to restore or cancel a Lumen Pro subscription.',
  'lumen/privacy': 'See how Lumen handles learning profiles, quiz progress, leaderboard entries and subscriptions, and how to make a privacy request.',
  'lumen/data-controls': 'Manage your Lumen profile, reset local quiz progress, check backup options or find the controls for your account and subscription.',
  'lumen/terms': 'Read the terms for Daily Spark and Lumen Pro, including offline access, subscription renewal, cancellation and purchase restoration.',
  'lumen/delete-account': 'Delete your Lumen account in the app or by email. Follow separate steps to clear local progress and cancel subscription renewal.',
};
const still = id => `<div class="scene" aria-hidden="true"><picture><source media="(max-aspect-ratio: 82/100)" srcset="${root}assets/still/${id}-tall.webp"><img src="${root}assets/still/${id}.webp" width="1600" height="900" alt=""></picture></div>`;
const foot = (id, path) => `<footer class="foot"><nav aria-label="${apps[id].name} help and policies"><a href="${root}${id}/">${apps[id].name}</a><a href="${root}${id}/get/"${path === 'get/index' ? ' aria-current="page"' : ''}>Get the app</a>${apps[id].links.map(([label, file]) => `<a href="${root}${id}/${file}.html"${file === path ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav><nav aria-label="Studio"><a href="${root}">All apps</a><a href="${root}contact.html">Contact</a></nav></footer>`;
const studioFoot = `<footer class="foot"><nav aria-label="Apps">${Object.entries(apps).map(([id, a]) => `<a href="${root}${id}/">${a.name}</a>`).join('')}</nav><nav aria-label="Studio"><a href="${root}">All apps</a><a href="${root}about.html">Studio</a><a href="https://github.com/acoaria4/gLitCh-Labs-Releases">GitHub</a></nav></footer>`;

async function reading(id, file) {
  const source = await readFile(new URL(`../scripts/v5-content/${id}/${file}.inc`, import.meta.url), 'utf8'), start = /^\s*<h1>([^<]+)<\/h1>\s*(?:<p class="meta">([\s\S]*?)<\/p>)?/.exec(source);
  if (!start) throw new Error(`${id}/${file}: expected a title first`);
  const [, title, meta = ''] = start, topics = []; // the numbered ids are public bookmarks: keep them in order
  const words = source.slice(start[0].length).replaceAll('\r\n', '\n').trim().replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/g, (_, rest, label) => {
    const given = /\bid="([^"]+)"/.exec(rest)?.[1], topic = given ?? `topic-${topics.length + 1}`; topics.push([topic, label.replace(/^\d+\.\s+/, '')]);
    return `<h2${rest}${given ? '' : ` id="${topic}"`} tabindex="-1">${label}</h2>`;
  });
  const contents = topics.length > 2 ? `\n    <details class="contents"><summary>On this page</summary><nav aria-label="On this page"><ol>${topics.map(([topic, label]) => `<li><a href="#${topic}">${label}</a></li>`).join('')}</ol></nav></details>` : '';
  const main = `<main id="main" tabindex="-1" class="reading-page">
  <a class="belongs" href="${root}${id}/">${icon(root, id, 40)}${named(id)}</a>
  <article id="content">
    <div class="mast">${still(id)}<div class="mast-words"><h1>${title}</h1>${meta ? `\n      <p class="meta">${meta.split(/<br\s*\/?>/).map(line => `<span>${line.trim()}</span>`).join(' ')}</p>` : ''}</div></div>${contents}
    <div class="words">
${words}
    </div>
  </article>
  ${foot(id, file)}
</main>`;
  const path = `${id}/${file}.html`;
  return [path, page({ path, place: id, title: `${title} · ${apps[id].name}`, description: summaries[`${id}/${file}`], main, head: file === 'invite' ? '\n  <script defer src="@root/invite.js"></script>' : '' })];
}
function install(id) { // on a computer each button comes with a code for the phone's camera; on a phone the button is enough
  const a = apps[id], beta = a.stores.some(s => s[2] === 'Beta'), path = `${id}/get/index.html`;
  const main = `<main id="main" tabindex="-1" class="get-page">
  ${still(id)}
  <section class="install" aria-labelledby="product-title">${icon(root, id, 88)}<h1 id="product-title">${a.name}<i>.</i></h1>
    <p class="lead">${beta ? 'Join the beta.' : 'Get the app.'} ${a.install}</p>
    <ul class="codes" id="download">${a.stores.map(s => `<li><img class="code" src="${root}assets/install-codes/${id}-${s[0]}.svg" width="148" height="148" alt="QR code for ${a.name} on ${s[1]}">${store(s)}</li>`).join('')}</ul>
    <p class="hint">Point your phone’s camera at a code.</p></section>
  ${foot(id, 'get/index')}
</main>`;
  return [path, page({ path, place: id, title: `Get ${a.name} · gLitCh Labs`, description: `${beta ? 'Join the beta of' : 'Download'} ${a.name} for Android or iOS. ${a.install}`, main })];
}
const contact = `<main id="main" tabindex="-1" class="desk">
  ${still('studio')}
  <section class="hello" id="content"><h1>Say hello.</h1>
    <p class="lead">Questions, feedback, or a collaboration in mind? Write to gLitCh Labs and we’ll get back when we can.</p>
    <a class="mail" href="mailto:${email}">${email}</a></section>
  <div class="help"><section><h2 id="topic-1">Help with an app</h2><ul>${Object.keys(apps).map(id => `<li><a href="${root}${id}/support.html">${icon(root, id, 44)}<span data-type="${id}">${apps[id].name}</span> <small>Support</small></a></li>`).join('')}</ul></section>
    <section><h2 id="topic-2">Share useful details</h2><p>For a product issue, include the app name, device model, operating system, and app version, along with what happened. Remove personal information from screenshots before sharing them.</p></section></div>
  ${studioFoot}
</main>`;
const missing = `<main id="main" tabindex="-1" class="desk lost">
  ${still('studio')}
  <section class="hello"><h1>Nothing on the table here.</h1>
    <p class="lead">This page may have moved, or the address may have a typo. The apps are where they always are.</p></section>
  <ul class="apps">${Object.entries(apps).map(([id, a]) => `<li><a href="${root}${id}/">${icon(root, id, 72)}<span>${named(id)}<small>${a.tag}</small></span></a></li>`).join('')}</ul>
  <p class="report"><a href="${root}contact.html">Report a broken link</a></p>
  ${studioFoot}
</main>`;

export async function documents() {
  return [
    ...await Promise.all(Object.entries(apps).flatMap(([id, a]) => [...a.links.map(([, file]) => file), ...(id === 'expenses' ? ['invite'] : [])].map(file => reading(id, file)))),
    ...Object.keys(apps).map(install),
    ['contact.html', page({ path: 'contact.html', place: 'studio', title: 'Contact the studio · gLitCh Labs', description: 'Contact gLitCh Labs about a collaboration, share feedback, or find support for Expenses, AURA and Lumen.', main: contact })],
    ['404.html', page({ path: '404.html', place: 'studio', title: 'Page not found · gLitCh Labs', description: 'Return to the studio, open an app or tell us about a broken link.', main: missing })],
  ];
}
