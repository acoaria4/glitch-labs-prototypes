// Run with Node 22+ after changing the collection shell or shared product content.
import { cp, mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { coverAsset, pageMetadata, PHONE_COVER_MEDIA, products } from '../v5/page-meta.js';
import { appWordmark, productDetails, storeLinks } from '../v5/stories.js';
import { html, metadataHead, publicBase, rehearsal, shell, studioSignature, velvettLink, velvettUrl } from './v5-shell.mjs';
import { downloadPages } from './v5-downloads.mjs';
import { documentPages } from './v5-documents.mjs';
import { studioPages } from './v5-studio.mjs';

const source = new URL('../v5/', import.meta.url);
const ids = Object.keys(products);
const check = process.argv.includes('--check');

function missingPage() {
  // A hosted 404 can be requested from any depth below the site root.
  const root = rehearsal ? '/' : './';
  const appLinks = ids.map(id => {
    const app = products[id];
    return `<a class="missing-app missing-${id}" href="${root}${id}/" tabindex="0">
          <span class="missing-art" aria-hidden="true"></span>
          <span class="missing-name">${appWordmark(app.name)}<small>${html(app.category)}</small></span>
          <span class="missing-arrow" aria-hidden="true">→</span>
        </a>`;
  });
  return shell({
    path: '404.html', title: 'Page not found · gLitCh Labs',
    description: 'Return to the gLitCh Labs collection, open an app or tell the studio about a broken link.',
    styles: ['wordmarks.css', 'missing.css'],
    body: `<main class="page-missing" id="main-content" tabindex="-1">
      <header class="missing-message">
        <p class="missing-code">Error 404</p>
        <h1>Page <em>not found.</em></h1>
        <div class="missing-actions">
          <a class="missing-home" href="${root}" tabindex="0">Explore the collection <span aria-hidden="true">→</span></a>
          <a class="studio-text-link" href="${root}contact.html" tabindex="0">Report a broken link <span aria-hidden="true">→</span></a>
        </div>
      </header>
      <nav class="missing-apps" aria-label="Find an app">${appLinks.join('\n        ')}</nav>
    </main>`,
  });
}

function soundSwitch(classes) {
  return `<button class="chrome-control sound-switch ${classes}" type="button" aria-pressed="false">
        <span class="sound-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
        <span class="sound-state">Sound off</span>
      </button>`;
}

function collection(card, rootPrefix) {
  const titleTag = card ? 'h2' : 'h1';
  // An HTML preload scanner fetches even images inside [hidden]. The router
  // restores these sources only when someone returns to the collection.
  const src = card ? 'data-src' : 'src';
  const srcset = card ? 'data-srcset' : 'srcset';
  const links = ids.map(id => `<a id="${id}" href="${rootPrefix}${id}/" class="object" tabindex="0">
          <span class="object-seat"><img ${src}="${rootPrefix}assets/${id}.webp" ${srcset}="${rootPrefix}assets/${id}-288.webp 288w, ${rootPrefix}assets/${id}-480.webp 480w, ${rootPrefix}assets/${id}.webp 1024w" sizes="(max-width: 600px) 140px, (max-aspect-ratio: 1/1) 184px, 240px"${!card && id === ids[0] ? ' fetchpriority="high"' : ''} class="object-art" width="1024" height="1024" alt=""></span>
          <span class="object-caption">
            <span class="object-name">${appWordmark(products[id].name)} <span class="object-arrow" aria-hidden="true">→</span></span>
            <span class="object-purpose">${html(products[id].category)}</span>
          </span>
        </a>`);
  return `<section class="collection-view" id="collection" aria-labelledby="collection-title"${card ? ' hidden' : ''}>
      <div class="fabric-stage" aria-hidden="true"><canvas class="fabric"></canvas></div>
      <${titleTag} class="collection-title" id="collection-title">
        <span class="title-line">Small by choice.</span>
        <span class="title-line"><em>Thoughtful by nature.</em></span>
      </${titleTag}>
      <nav id="home" class="objects" aria-label="Select an app">
        ${links.join('\n        ')}
      </nav>
      <div class="collection-foot">
        ${velvettLink('collection-velvett', `
          <span class="velvett-caption">Create an invitation or send a wish</span>`)}
        ${soundSwitch('js-control')}
      </div>
    </section>`;
}

function indexDialog(active, rootPrefix) {
  const links = ids.map((id, index) => `<a class="index-item" href="${rootPrefix}${id}/" tabindex="0"${active === id ? ' aria-current="page"' : ''}><span class="index-num">${String(index + 1).padStart(2, '0')}</span><img data-src="${rootPrefix}assets/${id}-288.webp" width="60" height="60" alt=""><span>${appWordmark(products[id].name)} <small>${html(products[id].category)}</small></span><i aria-hidden="true">→</i></a>`);
  return `<dialog id="collection-index" class="index-sheet" aria-labelledby="index-heading">
    <div class="index-inner">
      <div class="index-top">${studioSignature()}
        <button class="chrome-control index-close" type="button">Close <span class="cross-glyph" aria-hidden="true"></span></button>
      </div>
      <nav class="index-navigation" aria-labelledby="index-heading">
        <h2 id="index-heading">Collection index</h2>
        ${links.join('\n        ')}
        <a class="index-item index-velvett" href="${velvettUrl}" rel="external" tabindex="0">
          <span class="index-num">Web</span>
          <img data-src="${rootPrefix}assets/velvett-initial.svg" width="64" height="64" alt="">
          <span><span class="velvett-signature"><span class="velvett-mark">Velvett</span></span> <small>Invitations &amp; personal wishes</small></span>
          <i aria-hidden="true">↗</i>
        </a>
        <a class="index-return" href="${rootPrefix}">Back to the collection <span aria-hidden="true">↩</span></a>
      </nav>
      <div class="index-foot">
        <nav aria-label="Studio">
          <a href="${rootPrefix}about.html">About</a>
          <a href="${rootPrefix}contact.html">Contact</a>
        </nav>
        ${soundSwitch('index-sound')}
      </div>
    </div>
  </dialog>`;
}

function studioIdentity(meta) {
  const studio = { '@type': 'Organization', '@id': meta.url + '#organization', name: 'gLitCh Labs', url: meta.url };
  const site = {
    '@type': 'WebSite', '@id': meta.url + '#website', name: studio.name, url: meta.url,
    description: meta.description, inLanguage: 'en', publisher: { '@id': studio['@id'] },
  };
  const data = { '@context': 'https://schema.org', '@graph': [studio, site] };
  return `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;
}

function documentFor(id) {
  const app = products[id];
  const meta = pageMetadata(id, publicBase);
  const heading = app ? 'h1' : 'h2';
  const rootPrefix = app ? '../' : './';
  // Fragments aren't sent to a static host. Resolve the old bookmarks before
  // its HTML parser reaches the collection art or its blocking stylesheets.
  const legacy = app ? '' : `
  <script>
    const oldApp = location.hash.slice(1);
    if (oldApp === 'studio') location.replace(new URL('about.html' + location.search, document.baseURI));
    if (${JSON.stringify(ids)}.includes(oldApp)) location.replace(new URL(oldApp + '/' + location.search, document.baseURI));
  </script>`;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <base href="./">${legacy}
  ${metadataHead(meta, rootPrefix)}${app ? '' : '\n  ' + studioIdentity(meta)}
  ${app ? `<link rel="preload" as="image" fetchpriority="high" data-cover-preload media="${PHONE_COVER_MEDIA}" href="${rootPrefix}${coverAsset(id, true)}">
  <link rel="preload" as="image" fetchpriority="high" data-cover-preload media="not all and ${PHONE_COVER_MEDIA}" href="${rootPrefix}${coverAsset(id, false)}">` : `<link rel="preload" as="image" fetchpriority="low" href="${rootPrefix}assets/collection-satin.webp">`}
  ${['fonts', 'vendor/lenis', 'collection', 'stories', 'expenses', 'aura', 'lumen', 'wordmarks'].map(sheet => `<link rel="stylesheet" href="${rootPrefix}${sheet}.css">`).join('\n  ')}
  <script type="module" src="${rootPrefix}collection.js"></script>
  <script defer src="${rootPrefix}velvett.js"></script>
</head>
<body${app ? ` data-app="${id}"` : ''}>
  <a class="skip-link" href="#main-content" tabindex="0">Skip to content</a>
  <header class="masthead">
    <button class="chrome-control index-toggle js-control" type="button" aria-haspopup="dialog" aria-controls="collection-index" aria-expanded="false">
      <span class="menu-glyph" aria-hidden="true"></span>Index
    </button>
    ${studioSignature(rootPrefix)}
    <a id="studio" class="chrome-control studio-site" href="${rootPrefix}about.html"${app ? ' hidden' : ''}>Studio <span class="diagonal-arrow" aria-hidden="true">→</span></a>
    <a class="chrome-control close-story" href="${rootPrefix}" aria-label="Close story and return to collection"${app ? '' : ' hidden'}>Close <span class="cross-glyph" aria-hidden="true"></span></a>
  </header>
  <main id="main-content" tabindex="-1">
    ${collection(app, rootPrefix)}
    <article class="story-view" aria-labelledby="story-title"${app ? '' : ' hidden'}>
      <section class="story-cover" aria-labelledby="story-title">
        <div class="cover-photo" aria-hidden="true"></div>
        <div class="cover-type" id="product-title">
          <${heading} id="story-title" tabindex="-1">${app ? appWordmark(app.name) : ''}</${heading}>
          <p class="cover-intro">${app ? html(app.product.heroIntro) : ''}</p>
          <div class="cover-downloads">
            <nav id="download" tabindex="-1" class="download-options cover-stores" aria-label="${app ? app.name + ' downloads' : 'Downloads'}">${app ? storeLinks(app.product.stores, rootPrefix) : ''}</nav>
            <button type="button" class="scan-toggle" aria-haspopup="dialog" aria-controls="scan-sheet" hidden>
              <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M1 7V1h6m10 0h6v6m0 10v6h-6M7 23H1v-6"/>
                <path d="M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 17v-3h3m2-1v3m-3 3h4"/>
              </svg>
              <span>Scan with<br>your phone</span>
            </button>
          </div>
          <button type="button" class="read-story js-control"><span class="down-line" aria-hidden="true">↓</span> <span class="story-action">${app ? html(app.storyAction) : ''}</span></button>
        </div>
      </section>
      <div id="story-content"${app ? ` data-product="${id}"` : ''}>${app ? productDetails(app, rootPrefix) : ''}</div>
    </article>
  </main>
  ${indexDialog(id, rootPrefix)}
  <dialog id="scan-sheet" aria-labelledby="scan-title scan-instruction" aria-describedby="scan-note" data-lenis-prevent>
    <div class="scan-content">
      <button type="button" class="scan-close" aria-label="Close QR codes" autofocus><span class="cross-glyph" aria-hidden="true"></span></button>
      <div class="scan-cover">
        <div class="scan-emblem" aria-hidden="true"></div>
        <h2 id="scan-title"></h2>
        <p id="scan-note"></p>
      </div>
      <div class="scan-page">
        <p id="scan-instruction">Scan with your <em>phone</em></p>
        <div class="scan-codes"></div>
      </div>
    </div>
  </dialog>
</body>
</html>
`;
}

const pages = new Map([
  ...[null, ...ids].map(id => [id ? id + '/index.html' : 'index.html', documentFor(id)]),
  ...downloadPages(), ...await documentPages(), ...await studioPages(),
  ['404.html', missingPage()],
]);

let output = source;
if (rehearsal) {
  if (check) throw new Error('Use --check for the versioned preview. Use --stage-production to create a fresh rehearsal.');
  const cache = new URL('../.cache/', import.meta.url);
  await mkdir(cache, { recursive: true });
  const dir = await mkdtemp(new URL('v5-rehearsal-', cache));
  output = new URL(pathToFileURL(dir).href + '/');
  const locations = [...pages]
    .filter(([, content]) => content.includes('<meta name="robots" content="index,follow">'))
    .map(([path]) => new URL(path.replace(/index\.html$/, ''), publicBase).href);
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${locations.map(url => `  <url><loc>${html(url)}</loc></url>`).join('\n')}
</urlset>
`;
  await writeFile(new URL('sitemap.xml', output), sitemap);
  await writeFile(new URL('robots.txt', output), `User-agent: *\nAllow: /\nSitemap: ${publicBase}sitemap.xml\n`);
  for (const entry of await readdir(source, { withFileTypes: true })) {
    if (['assets', 'products', 'vendor', 'CNAME', '.nojekyll', 'googleb368479d645c4aab.html'].includes(entry.name)
        || /\.(js|css)$/.test(entry.name)) {
      await cp(new URL(entry.name, source), new URL(entry.name, output), { recursive: entry.isDirectory() });
    }
  }
}
for (const [relativePath, content] of pages) {
  const path = new URL(relativePath, output);
  if (check) {
    if (await readFile(path, 'utf8') !== content) throw new Error('Regenerate ' + path.pathname);
  } else {
    await mkdir(new URL('./', path), { recursive: true });
    await writeFile(path, content);
  }
}
console.log(`${check ? 'Checked' : 'Generated'} ${pages.size} pages at ${fileURLToPath(output)}`);
