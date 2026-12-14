import { pageMetadata, products, PUBLIC_BASE } from '../v5/page-meta.js';

// Production metadata is available only in the separate, local rehearsal build.
export const rehearsal = process.argv.includes('--stage-production');
export const publicBase = rehearsal ? 'https://theglitchlabs.com/' : PUBLIC_BASE;

export function html(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
}

// Centres in the original 512 px studio-dots.png. The seven rows have
// different spacing, so each facet grows around its own centre.
const columns = [14, 91, 172, 256, 341, 422, 499];
const rows = [23, 93, 171, 260, 349, 426, 495];
const rowWidths = [1, 5, 7, 7, 7, 5, 1];
const studioDots = rows.map((y, row) => {
  const half = (rowWidths[row] - 1) / 2;
  return columns.slice(3 - half, 4 + half).map((x, index) => {
    const delay = Math.round(Math.hypot(index - half, row - 3) * 32);
    const axis = (row === 3) !== (index === half);
    return `<i style="--x:${x};--y:${y};--delay:${delay}ms"${axis ? ' class="axis"' : ''}></i>`;
  }).join('');
}).join('\n          ');

export function studioSignature(root, className = 'studio-signature') {
  const face = `<span class="signature-face">
        <span class="signature-symbol" aria-hidden="true">${root ? studioDots : ''}</span>
        <span class="signature-type"><span class="signature-name">${root ? 'gL<span>i</span>tCh' : 'gLitCh'}</span> <small>Labs</small></span>
      </span>`;
  if (!root) return `<span class="studio-signature">${face}</span>`;
  return `<a class="${className}" href="${root}" tabindex="0" aria-label="gLitCh Labs collection">${face}</a>`;
}

export const velvettUrl = 'https://velvett.studio/';

export function velvettLink(className, description = '') {
  return `<a class="${className}" href="${velvettUrl}" tabindex="0">
          <span class="velvett-signature"><span class="velvett-mark">Velvett</span> <span aria-hidden="true">↗</span></span>${description}
        </a>`;
}

export function metadataHead(meta, root, indexable = rehearsal) {
  return `<meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="${meta.theme}">
  <meta name="robots" content="${indexable ? 'index,follow' : 'noindex,nofollow'}">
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
  <link rel="icon" href="${root}assets/studio-favicon.ico" type="image/x-icon">`;
}

export function shell({ path, title, description, appId, body, preloadImage, styles = [], scripts = [], footerResources = true }) {
  const missing = path === '404.html';
  // A host serves 404.html at the requested (possibly nested) URL.
  const root = missing && rehearsal ? '/' : '../'.repeat(path.split('/').length - 1) || './';
  const app = products[appId];
  const invite = path === 'expenses/invite.html';
  const installPage = app && path === appId + '/get/index.html';
  const backToTop = path === 'about.html' || (app && !installPage && !invite);
  const activeLink = (href, label) =>
    `<a href="${root}${href}"${href === path.replace(/index\.html$/, '') ? ' aria-current="page"' : ''}>${label}</a>`;
  const meta = {
    ...pageMetadata(appId, publicBase), title, description,
    url: new URL(path.replace(/index\.html$/, ''), publicBase).href,
  };
  const resources = app && footerResources ? app.product.resources.map(r => activeLink(r.href, r.label)).join(' ') : '';
  const productNav = resources && !installPage
    ? `<nav aria-label="${app.name} resources">${activeLink(appId + '/', app.name + '.')} ${activeLink(appId + '/get/', 'Get the app')} ${resources}</nav>\n    `
    : '';
  const github = '<a href="https://github.com/acoaria4/gLitCh-Labs-Releases">GitHub <span aria-hidden="true">↗</span></a>';
  const footer = installPage
    ? `<a href="${root}">Collection <span aria-hidden="true">↩</span></a>
    <button type="button" class="install-help" popovertarget="install-resources">Help &amp; policies <span aria-hidden="true">+</span></button>
    <nav aria-label="${app.name} resources" id="install-resources" popover>
      <button type="button" class="install-dismiss" popovertarget="install-resources" popovertargetaction="hide" aria-label="Close resources">×</button>
      <h2 class="install-help-title">Help &amp; policies</h2>
      ${resources} ${github}
    </nav>`
    : `${productNav}<div><a href="${root}">Back to the collection <span aria-hidden="true">↩</span></a>
    <nav aria-label="Studio links">${activeLink('about.html', 'About')} ${activeLink('contact.html', 'Contact')} ${github}${backToTop ? ' <a href="#main-content">Back to top <span aria-hidden="true">↑</span></a>' : ''}</nav></div>`;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">${invite ? '\n  <meta name="referrer" content="no-referrer">' : ''}
  ${metadataHead(meta, root, rehearsal && !missing && !invite)}${preloadImage ? `\n  <link rel="preload" as="image" fetchpriority="high" href="${root}${preloadImage}">` : ''}
  ${['fonts.css', 'pages.css', ...styles].map(s => `<link rel="stylesheet" href="${root}${s}">`).join('\n  ')}${scripts.map(s => `\n  <script defer src="${root}${s}"></script>`).join('')}
</head>
<body class="studio-shell"${app ? ` data-app="${appId}"` : ''}>
  <a class="page-skip" href="#main-content" tabindex="0">Skip to content</a>
  <header class="page-masthead">
    ${studioSignature(root, 'page-signature')}
    <nav aria-label="Studio navigation">${installPage ? '' : activeLink('', 'Apps') + ' '}${activeLink('about.html', 'About')} ${activeLink('contact.html', 'Contact')}</nav>
  </header>
  ${body}
  <footer class="page-footer">
    ${footer}
  </footer>
</body>
</html>
`;
}
