import { readFile, readdir } from 'node:fs/promises';
import { products } from '../v5/page-meta.js';
import { appWordmark } from '../v5/stories.js';
import { shell } from './v5-shell.mjs';

// Keep search and share summaries separate from the published document text.
const descriptions = {
  'expenses/support.html': 'Get help with Expenses backups, group invitations, business sync, invoices, payments and moving to a new phone.',
  'expenses/privacy.html': 'Learn what Expenses stores on your device and in Supabase, who can see group details, how Business sync works and how to delete your data.',
  'expenses/delete-account.html': 'Delete your Expenses account in Settings or request deletion without the app. See what happens to your businesses, groups and saved files.',
  'expenses/invite.html': 'Join a shared group in Expenses with the invited phone number, install the app or get help with your invitation.',
  'aura/support.html': 'Check the birth details and location used in an AURA chart, manage saved profiles or ask for help with a purchased report.',
  'aura/privacy.html': 'Learn how AURA uses birth details to calculate charts, where it stores profiles and how to control optional cloud backups.',
  'aura/data-controls.html': 'Export or import AURA horoscopes, manage cloud backups, clear the local cache or request account deletion.',
  'aura/terms.html': 'Read the terms for using AURA, entering birth details and buying detailed prediction reports, including help with payment or delivery.',
  'lumen/support.html': 'Report an error in a Lumen quiz, get help with Daily Spark or find out how to restore or cancel a Lumen Pro subscription.',
  'lumen/privacy.html': 'See how Lumen handles learning profiles, quiz progress, leaderboard entries and subscriptions, and how to make a privacy request.',
  'lumen/data-controls.html': 'Manage your Lumen profile, reset local quiz progress, check backup options or find the controls for your account and subscription.',
  'lumen/terms.html': 'Read the terms for Daily Spark and Lumen Pro, including offline access, subscription renewal, cancellation and purchase restoration.',
  'lumen/delete-account.html': 'Delete your Lumen account in the app or by email. Follow separate steps to clear local progress and cancel subscription renewal.',
};

// Numbered topics and manually named exceptions are already public bookmarks.
function documentContent(source) {
  const topics = [];
  const sourceHead = /^\s*<h1>([^<]+)<\/h1>\s*(?:<p class="meta">([\s\S]*?)<\/p>)?/.exec(source);
  if (!sourceHead) throw new Error('Expected a document title at the start of the content.');
  const [, title, meta = ''] = sourceHead;
  const metadata = meta.split(/<br\s*\/?>/).map(line => `<span>${line.trim()}</span>`).join(' ');
  const mast = `<header class="document-mast">
      <div class="mast-inner"><h1>${title}</h1>${meta ? '\n        <p class="meta">' + metadata + '</p>' : ''}
      </div>
      <div class="mast-plate" aria-hidden="true"></div>
    </header>`;
  const content = source.slice(sourceHead[0].length)
    .replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/g, (_, attrs, label) => {
      const existing = /\bid="([^"]+)"/.exec(attrs);
      const id = existing?.[1] ?? `topic-${topics.length + 1}`;
      topics.push({ id, label: label.replace(/^\d+\.\s+/, '') });
      const heading = label.replace(/^(\d+\.)\s+/, '<span class="topic-number">$1</span> ');
      return `<h2${attrs}${existing ? '' : ` id="${id}"`} tabindex="-1">${heading}</h2>`;
    })
    .replaceAll('class="cta"', 'class="doc-action"');
  return { title, mast, topics, content };
}

function sectionIndex(topics) {
  const links = topics.map(({ id, label }) => `<li><a href="#${id}">${label}</a></li>`).join('\n');
  const index = `<summary>On this page</summary><nav aria-label="Document sections"><ol>${links}</ol></nav>`;
  // Two native disclosures give each layout a useful initial state even without scripts.
  return `<aside class="reader-index">
    <details class="contents-wide" open>${index}</details>
    <details class="contents-compact">${index}</details>
  </aside>`;
}

export async function documentPages() {
  const pages = [];
  for (const [appId, { name, product }] of Object.entries(products)) {
    const directory = new URL(`./v5-content/${appId}/`, import.meta.url);
    const files = (await readdir(directory)).filter(file => file.endsWith('.inc')).sort();

    for (const file of files) {
      const key = file.slice(0, -4);
      const path = `${appId}/${key}.html`;
      if (!descriptions[path]) throw new Error('Missing document description for ' + path);
      const { title, mast, topics, content } = documentContent(await readFile(new URL(file, directory), 'utf8'));
      const index = topics.length > 2 ? sectionIndex(topics) : '';
      const links = product.resources.map(({ label, href }) =>
        `<a href="../${href}"${href === path ? ' aria-current="page"' : ''}>${label}</a>`
      ).join('\n');
      const body = `<main class="resource-document" data-kind="${key}" id="main-content" tabindex="-1">
  <div class="resource-strip"><nav aria-label="${name} resources">
    <a class="resource-brand" href="./"><img src="../assets/${appId}-288.webp" alt="" width="32" height="32">${appWordmark(name)}</a>
    <a href="#resources">App resources <span aria-hidden="true">↓</span></a>
  </nav></div>
  <article class="document-content" id="content">
    ${mast}
    <div class="document-spread${index ? '' : ' short-document'}">${index ? '\n      ' + index : ''}
      <div class="reading-column">${content.trim()}</div>
    </div>
  </article>
  <section class="resource-directory" id="resources" tabindex="-1" aria-labelledby="resources-title">
    <h2 id="resources-title">${appWordmark(name)} resources</h2>
    <nav aria-label="All ${name} resources">
      ${links}
      <a href="get/">Get the app <span aria-hidden="true">→</span></a>
    </nav>
  </section>
</main>`;
      pages.push([path, shell({
        path, appId, title: `${title} · ${name}`,
        description: descriptions[path], body,
        styles: ['wordmarks.css', 'documents.css'], scripts: key === 'invite' ? ['invite.js'] : [], footerResources: false,
      })]);
    }
  }
  return pages;
}
