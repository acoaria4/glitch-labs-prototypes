import { readFile, readdir } from 'node:fs/promises';
import { products } from '../v5/page-meta.js';
import { shell } from './v5-shell.mjs';

const pageLabels = {
  support: 'Support',
  privacy: 'Privacy',
  terms: 'Terms of service',
  'data-controls': 'Data controls',
  'delete-account': 'Delete account',
  invite: 'Group invite',
};

// Keep the published heading IDs stable, including numbered topics and manual exceptions.
function articleContent(source, key) {
  const topics = [];
  let article = source.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/g, (_, attrs, label) => {
    const existing = /\bid="([^"]+)"/.exec(attrs);
    const id = existing?.[1] ?? `topic-${topics.length + 1}`;
    topics.push(`<li><a href="#${id}">${label}</a></li>`);
    return `<h2${attrs}${existing ? '' : ` id="${id}"`}>${label}</h2>`;
  }).replaceAll('class="cta"', 'class="doc-action"');

  if (key === 'privacy') {
    const contents = `<details class="document-toc"><summary>On this page</summary><ol>${topics.join('')}</ol></details>`;
    article = article.replace('</h1>', `</h1>\n${contents}`);
  }
  return article;
}

export async function documentPages() {
  const pages = [];
  for (const [appId, { name }] of Object.entries(products)) {
    const directory = new URL(`./v5-content/${appId}/`, import.meta.url);
    const files = await readdir(directory);
    const keys = Object.keys(pageLabels).filter(key => files.includes(`${key}.inc`));

    for (const key of keys) {
      const source = await readFile(new URL(`${key}.inc`, directory), 'utf8');
      const title = source.match(/<h1>([^<]+)<\/h1>/)[1];
      const path = `${appId}/${key}.html`;
      const links = keys.filter(item => item !== 'invite' || key === item).map(item =>
        `<a href="${item}.html"${key === item ? ' aria-current="page"' : ''}>${pageLabels[item]}</a>`
      ).join('\n');
      const body = `<main class="resource-document" id="main-content" tabindex="-1">
  <div class="resource-reading">
    <a class="resource-breadcrumb" href="./"><span aria-hidden="true">←</span> ${name}</a>
    <article class="document-content" id="content">${articleContent(source, key)}</article>
  </div>
  <aside class="resource-index"><nav aria-label="${name} pages">
    <a href="./">Overview</a>
    <a href="get/">Get the app</a>
    ${links}
  </nav></aside>
</main>`;
      pages.push([path, shell({
        path, appId, title: `${title} · ${name}`,
        description: `${title} for ${name} by gLitCh Labs.`, body,
        styles: ['documents.css'], scripts: key === 'invite' ? ['invite.js'] : [], footerResources: false,
      })]);
    }
  }
  return pages;
}
