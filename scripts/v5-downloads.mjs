import { products } from '../v5/page-meta.js';
import { appWordmark, storeLinks } from '../v5/stories.js';
import { html, shell } from './v5-shell.mjs';
import { installCodes } from './v5-install-codes.mjs';

// Mirror the same three phases on either side of the full brass disc.
const phases = `<svg class="install-phases" aria-hidden="true" viewBox="0 0 92 16" fill="currentColor">
  <path d="M8 1a7 7 0 0 1 0 14A4.7 7 0 0 0 8 1Z"/>
  <path d="M45 1a7 7 0 1 1 0 14Z"/>
  <path d="M82 1a7 7 0 0 1 0 14A3.5 7 0 0 1 82 1Z"/>
</svg>`;

export function downloadPages() {
  return Object.entries(products).map(([id, { name, product }]) => {
    const path = `${id}/get/index.html`;
    const beta = product.stores.some(store => store.status === 'Beta');
    const ornament = id === 'aura' ? phases : '';
    const appIcon = `<img src="../../assets/${id}-288.webp" width="64" height="64" alt="">`;
    const body = `<main id="main-content" tabindex="-1" class="install-page install-${id}" aria-labelledby="product-title">
      <header class="install-cover">
        <div class="cover-illustration" aria-hidden="true"><img src="../../assets/${id}-world-1050.webp" srcset="../../assets/${id}-world-1050.webp 1050w, ../../assets/${id}-world.webp 1672w" sizes="(max-width: 780px) 100vw, 53vw" width="1050" height="591" alt="" fetchpriority="high"></div>
        <div class="cover-caption">
          <h1 id="product-title">${appWordmark(name)}</h1>
          <p>${html(product.heroIntro)}</p>
        </div>
      </header>
      <section class="install-leaf" aria-labelledby="install-title">
        <div class="install-leaf-inner">
          <header class="install-heading">
            <div class="install-seal" aria-hidden="true">
              ${ornament}${appIcon}${ornament}
            </div>
            <h2 id="install-title">${beta ? 'Join the <em>beta.</em>' : 'Get the <em>app.</em>'}</h2>
          </header>
          <nav id="download" class="install-stores" aria-label="${name} downloads">${storeLinks(product.stores, '../../')}
          </nav>
          <p class="install-availability">${html(product.installNote)}</p>
          <div class="install-tools">
            <button type="button" class="install-handoff" popovertarget="install-qr">Scan with your phone</button>
            <section id="install-qr" popover aria-labelledby="handoff-title" aria-describedby="handoff-note">
              <button type="button" class="install-dismiss" popovertarget="install-qr" popovertargetaction="hide" aria-label="Close QR codes">
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18"><path d="M3 3l12 12M3 15 15 3" stroke="currentColor" stroke-width="1.5"/></svg>
              </button>
              <header class="handoff-cover">
                ${appIcon}
                <h3 id="handoff-title">${appWordmark(name)}</h3>
                <p id="handoff-note">Scan with your phone’s camera.</p>
              </header>
              <div class="handoff-codes">${installCodes(id, product.stores)}
              </div>
            </section>
            <a class="install-story" href="../">Explore ${appWordmark(name)} <span aria-hidden="true">→</span></a>
          </div>
        </div>
      </section>
    </main>`;
    return [path, shell({
      path, title: `Get ${name} · gLitCh Labs`,
      description: beta ? `Get ${name}. ${product.availability}` : `Download ${name} for Android or iOS. ${product.installNote}`,
      appId: id, body, styles: ['wordmarks.css', 'downloads.css', 'install-covers.css'],
    })];
  });
}
