import { products } from '../v5/page-meta.js';
import { appWordmark, storeLinks } from '../v5/stories.js';
import { html, shell } from './v5-shell.mjs';
import { installCodes } from './v5-install-codes.mjs';

export function downloadPages() {
  return Object.entries(products).map(([id, { name, product }]) => {
    const path = `${id}/get/index.html`;
    const beta = product.stores.some(store => store.status === 'Beta');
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
            <img src="../../assets/${id}-288.webp" width="64" height="64" alt="">
            <h2 id="install-title">${beta ? 'Join the <em>beta.</em>' : 'Get the <em>app.</em>'}</h2>
          </header>
          <nav id="download" class="install-stores" aria-label="${name} downloads">${storeLinks(product.stores, '../../')}
          </nav>
          <p class="install-availability">${html(product.installNote)}</p>
          <div class="install-tools">
            ${installCodes(id, product.stores)}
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
