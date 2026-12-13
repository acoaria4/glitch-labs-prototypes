import { pageMetadata, products, PUBLIC_BASE } from '../v5/page-meta.js';

// Production metadata is available only in the separate, local rehearsal build.
export const rehearsal = process.argv.includes('--stage-production');
export const publicBase = rehearsal ? 'https://theglitchlabs.com/' : PUBLIC_BASE;

export function html(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
}

// Each quarter takes eight dots from the studio mark. The 33rd stays at the centre.
const quarter = [
  'M0 -50 L3 -45 0 -40 -3 -45Z',
  'M0 -37 Q8 -27 0 -17 Q-8 -27 0 -37Z',
  'M0 -14 L2.5 -10 0 -6 -2.5 -10Z',
  'M3 -39 Q20 -26 4 -10 Q12 -26 3 -39Z',
  'M5 -5 Q12 -7 12 -12 Q6 -12 5 -5Z',
  'M32 -32 L30 -26 26 -26 26 -30Z',
  'M24 -24 Q23 -15 14 -14 Q15 -23 24 -24Z',
  'M39 -3 Q26 -20 10 -4 Q26 -12 39 -3Z',
].map(d => `<path d="${d}"/>`).join('');
const rosette = `<svg viewBox="-50 -50 100 100" width="0" height="0" focusable="false">
          <circle r="4"/>
          ${[0, 90, 180, 270].map(angle => `<g transform="rotate(${angle})">${quarter}</g>`).join('\n          ')}
        </svg>`;

export function studioSignature(root, className = 'studio-signature') {
  const name = 'gLitCh';
  const letters = [...name].map(letter => `<span data-letter="${letter}">${letter}</span>`).join('');
  const face = `<span class="signature-face">
        <span class="signature-symbol" aria-hidden="true">${root ? rosette : ''}</span>
        <span class="signature-type"><span class="signature-name">${root ? letters : name}</span> <small>Labs</small></span>
      </span>`;
  if (!root) return `<span class="studio-signature">${face}</span>`;
  return `<a class="${className}" href="${root}" tabindex="0" aria-label="gLitCh Labs collection">${face}</a>`;
}

export function velvettLink(className, description = '') {
  return `<a class="${className}" href="https://velvett.studio/">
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
  const footer = app && footerResources
    ? `<nav aria-label="${app.name} resources">${installPage ? '' : activeLink(appId + '/', app.name + '.') + ' ' + activeLink(appId + '/get/', 'Get the app') + ' '}${app.product.resources.map(r => activeLink(r.href, r.label)).join(' ')}</nav>`
    : '';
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
  <footer class="page-footer">${footer ? '\n    ' + footer : ''}
    <div><a href="${root}">Back to the collection <span aria-hidden="true">↩</span></a>
    <nav aria-label="Studio links">${activeLink('about.html', 'About')} ${activeLink('contact.html', 'Contact')} <a href="https://github.com/acoaria4/gLitCh-Labs-Releases">GitHub <span aria-hidden="true">↗</span></a>${backToTop ? ' <a href="#main-content">Back to top <span aria-hidden="true">↑</span></a>' : ''}</nav></div>
  </footer>
</body>
</html>
`;
}
