import { expensePrint, mountExpensePrint } from './expense-print.js';
import { moonPhases, mountMoonPhases } from './moon-phases.js';
import { recallBook, mountRecallBook } from './recall-book.js';
import { expensesProduct } from './products/expenses.js';
import { auraProduct } from './products/aura.js';
import { lumenProduct } from './products/lumen.js';

export const chapters = {
  expenses: {
    name: 'Expenses', accessVerb: 'Get',
    product: expensesProduct, opening: expensePrint, mount: mountExpensePrint,
  },
  aura: {
    name: 'AURA', accessVerb: 'Try',
    product: auraProduct, opening: moonPhases, mount: mountMoonPhases,
  },
  lumen: {
    name: 'Lumen', accessVerb: 'Try',
    product: lumenProduct, opening: recallBook, mount: mountRecallBook,
  },
};

export function appWordmark(name) {
  return `<span data-wordmark="${name.toLowerCase()}">${name}<span class="name-dot" aria-hidden="true">.</span></span>`;
}

function productOverview({ name, product }) {
  const section = document.createElement('section');
  section.className = 'product-overview';
  section.setAttribute('aria-labelledby', 'product-title');
  section.innerHTML = `
    <div class="product-spread">
      <header class="product-heading">
        <p class="product-label">Inside ${appWordmark(name)}</p>
        <h2 id="product-title">${product.title.map(line => `<span>${line}</span>`).join(' ')}</h2>
      </header>
      <dl class="product-features">${product.features.map(feature => `
        <div><dt>${feature.title}</dt><dd>${feature.text}</dd></div>`).join('')}</dl>
    </div>`;
  return section;
}

export function storeLinks(stores) {
  return stores.map(({ platform, status, label, href }) => `
    <a class="store-option" href="${href}">
      <span class="store-medallion" aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false"><use href="assets/store-marks.svg#${platform.toLowerCase()}"></use></svg>
      </span>
      <span class="store-caption">
        <span class="store-platform">${status ? platform + ' · ' + status : platform}</span>
        <span class="store-destination"><span class="store-name">${label}</span><span class="store-arrow" aria-hidden="true">↗</span></span>
      </span>
    </a>`).join('');
}

function productAccess({ name, product, accessVerb }) {
  const footer = document.createElement('footer');
  footer.id = 'story-links';
  footer.className = 'study-close';
  footer.setAttribute('aria-labelledby', 'access-title');
  footer.innerHTML = `
    <div class="product-release">
      <div class="release-copy">
        <h2 id="access-title">${accessVerb} ${appWordmark(name)}</h2>
        <p>${product.availability}</p>
      </div>
      <nav class="download-options store-links" aria-label="${name} downloads">
        ${storeLinks(product.stores)}
      </nav>
    </div>
    <div class="product-colophon">
      <nav class="product-resources" aria-label="${name} resources">
        ${product.resources.map(resource => `<a href="${resource.href}">${resource.label}</a>`).join('')}
      </nav>
      <a class="study-return" href="#collection">Back to the collection <span aria-hidden="true">↩</span></a>
    </div>`;
  return footer;
}

// Each chapter owns its observer, including during rapid index or history changes.
function watchEditorialEntries(container) {
  if (!('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove('awaiting-entry');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -20px' });
  const entries = container.querySelectorAll('.product-heading, .product-features, .product-features > div, .product-colophon');
  for (const entry of entries) {
    entry.classList.add('awaiting-entry');
    observer.observe(entry);
  }
  return observer;
}

export function renderStory(appId, container) {
  const chapter = chapters[appId];
  if (!chapter) {
    container.replaceChildren();
    return;
  }
  const opening = chapter.opening();
  container.replaceChildren(opening, productOverview(chapter), productAccess(chapter));
  const scene = chapter.mount(opening);
  const entries = watchEditorialEntries(container);
  return {
    ...scene,
    destroy() {
      entries?.disconnect();
      scene.destroy();
    },
  };
}
