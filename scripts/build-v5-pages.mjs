// Run with Node 22+ after changing the collection shell or shared product content.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { coverAsset, pageMetadata, PHONE_COVER_MEDIA, products } from '../v5/page-meta.js';
import { appWordmark, productDetails, storeLinks } from '../v5/stories.js';

const output = new URL('../v5/', import.meta.url);
const ids = Object.keys(products);
const check = process.argv.includes('--check');

function html(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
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
  const links = ids.map((id, index) => `<a id="${id}" href="${rootPrefix}${id}/" class="object" tabindex="0">
          <span class="object-seat"><img ${src}="${rootPrefix}assets/${id}.webp" ${srcset}="${rootPrefix}assets/${id}-480.webp 480w, ${rootPrefix}assets/${id}.webp 1024w" sizes="(max-width: 600px) 145px, 300px" class="object-art" width="1024" height="1024" alt=""></span>
          <span class="object-caption"><span class="object-number" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>${appWordmark(products[id].name)} <span class="object-arrow" aria-hidden="true">↗</span></span>
        </a>`);
  return `<section class="collection-view" id="collection" aria-labelledby="collection-title"${card ? ' hidden' : ''}>
      <div class="fabric-stage" aria-hidden="true"><canvas class="fabric"></canvas></div>
      <nav class="objects" aria-label="Select an app">
        ${links.join('\n        ')}
      </nav>
      <${titleTag} class="collection-title" id="collection-title">
        <span class="title-line">Small by choice.</span>
        <span class="title-line"><em>Thoughtful by nature.</em></span>
      </${titleTag}>
      <div class="collection-foot">
        <p class="explore-hint"><span class="hint-line" aria-hidden="true"></span>Choose an app to explore</p>
        ${soundSwitch('js-control')}
      </div>
    </section>`;
}

function indexDialog(active, rootPrefix) {
  const links = ids.map((id, index) => `<a class="index-item" href="${rootPrefix}${id}/" tabindex="0"${active === id ? ' aria-current="page"' : ''}><span class="index-num">${String(index + 1).padStart(2, '0')}</span><img data-src="${rootPrefix}assets/${id}-480.webp" width="60" height="60" alt=""><span>${appWordmark(products[id].name)} <small>${html(products[id].category)}</small></span><i aria-hidden="true">↗</i></a>`);
  return `<dialog id="collection-index" class="index-sheet" aria-labelledby="index-heading">
    <div class="index-inner">
      <div class="index-top"><span class="studio-signature"><span class="signature-type">gLitCh <small>Labs</small></span></span>
        <button class="chrome-control index-close" type="button">Close <span class="cross-glyph" aria-hidden="true"></span></button>
      </div>
      <nav class="index-navigation" aria-labelledby="index-heading">
        <h2 id="index-heading">Collection index</h2>
        ${links.join('\n        ')}
        <a class="index-return" href="${rootPrefix}">View the collection <span aria-hidden="true">→</span></a>
      </nav>
      ${soundSwitch('index-sound')}
    </div>
  </dialog>`;
}

function documentFor(id) {
  const app = products[id];
  const meta = pageMetadata(id);
  const heading = app ? 'h1' : 'h2';
  const rootPrefix = app ? '../' : './';
  // Fragments aren't sent to a static host. Resolve the old bookmarks before
  // its HTML parser reaches the collection art or its blocking stylesheets.
  const legacy = app ? '' : `
  <script>
    const oldApp = location.hash.slice(1);
    if (${JSON.stringify(ids)}.includes(oldApp)) location.replace(new URL(oldApp + '/' + location.search, document.baseURI));
  </script>`;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <base href="./">${legacy}
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="${meta.theme}">
  <meta name="robots" content="noindex,nofollow">
  <meta name="description" content="${html(meta.description)}">
  <title>${html(meta.title)}</title>
  <link rel="canonical" href="${html(meta.url)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="gLitCh Labs">
  <meta property="og:title" content="${html(meta.title)}">
  <meta property="og:description" content="${html(meta.description)}">
  <meta property="og:url" content="${html(meta.url)}">
  <meta property="og:image" content="${html(meta.image)}">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${html(meta.imageAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${html(meta.title)}">
  <meta name="twitter:description" content="${html(meta.description)}">
  <meta name="twitter:image" content="${html(meta.image)}">
  <meta name="twitter:image:alt" content="${html(meta.imageAlt)}">
  <link rel="icon" type="image/x-icon" sizes="16x16 24x24 32x32 48x48 64x64" href="${rootPrefix}assets/studio-favicon.ico">
  ${app ? `<link rel="preload" as="image" fetchpriority="high" data-cover-preload media="${PHONE_COVER_MEDIA}" href="${rootPrefix}${coverAsset(id, true)}">
  <link rel="preload" as="image" fetchpriority="high" data-cover-preload media="not all and ${PHONE_COVER_MEDIA}" href="${rootPrefix}${coverAsset(id, false)}">` : `<link rel="preload" as="image" fetchpriority="high" href="${rootPrefix}assets/collection-satin.webp">`}
  ${['vendor/lenis', 'collection', 'stories', 'expenses', 'aura', 'lumen', 'wordmarks'].map(sheet => `<link rel="stylesheet" href="${rootPrefix}${sheet}.css">`).join('\n  ')}
  <script type="module" src="${rootPrefix}collection.js"></script>
</head>
<body${app ? ` data-app="${id}"` : ''}>
  <a class="skip-link" href="#main-content" tabindex="0">Skip to content</a>
  <header class="masthead">
    <button class="chrome-control index-toggle js-control" type="button" aria-haspopup="dialog" aria-controls="collection-index" aria-expanded="false">
      <span class="menu-glyph" aria-hidden="true"></span>Index
    </button>
    <a class="studio-signature" href="${rootPrefix}" aria-label="gLitCh Labs collection">
      <span class="signature-type">gLitCh <small>Labs</small></span>
    </a>
    <a class="chrome-control studio-site" href="https://theglitchlabs.com/"${app ? ' hidden' : ''}>Studio <span class="diagonal-arrow" aria-hidden="true">↗</span></a>
    <a class="chrome-control close-story" href="${rootPrefix}" aria-label="Close story and return to collection"${app ? '' : ' hidden'}>Close <span class="cross-glyph" aria-hidden="true"></span></a>
  </header>
  <main id="main-content" tabindex="-1">
    ${collection(app, rootPrefix)}
    <article class="story-view" aria-labelledby="story-title"${app ? '' : ' hidden'}>
      <section class="story-cover" aria-labelledby="story-title">
        <div class="cover-photo" aria-hidden="true"></div>
        <div class="cover-type">
          <${heading} id="story-title" tabindex="-1">${app ? appWordmark(app.name) : ''}</${heading}>
          <p class="cover-intro">${app ? html(app.product.heroIntro) : ''}</p>
          <nav class="download-options cover-stores" aria-label="${app ? app.name + ' downloads' : 'Downloads'}">${app ? storeLinks(app.product.stores, rootPrefix) : ''}</nav>
          <button type="button" class="read-story js-control"><span class="down-line" aria-hidden="true">↓</span> Explore the story</button>
        </div>
      </section>
      <div id="story-content"${app ? ` data-product="${id}"` : ''}>${app ? productDetails(app, rootPrefix) : ''}</div>
    </article>
  </main>
  ${indexDialog(id, rootPrefix)}
</body>
</html>
`;
}

for (const id of [null, ...ids]) {
  const dir = id ? new URL(id + '/', output) : output;
  const path = new URL('index.html', dir);
  const content = documentFor(id);
  if (check) {
    if (await readFile(path, 'utf8') !== content) throw new Error('Regenerate ' + path.pathname);
  } else {
    await mkdir(dir, { recursive: true });
    await writeFile(path, content);
  }
}
