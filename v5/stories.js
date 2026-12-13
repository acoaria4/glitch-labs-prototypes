import { expensePrint, mountExpensePrint } from './expense-print.js';
import { moonPhases, mountMoonPhases } from './moon-phases.js';
import { recallBook, mountRecallBook } from './recall-book.js';
import { products } from './page-meta.js';

export const chapters = {
  expenses: { ...products.expenses, opening: expensePrint, mount: mountExpensePrint },
  aura: { ...products.aura, opening: moonPhases, mount: mountMoonPhases },
  lumen: { ...products.lumen, opening: recallBook, mount: mountRecallBook },
};

export function appWordmark(name) {
  return `<span data-wordmark="${name.toLowerCase()}">${name}<span class="name-dot" aria-hidden="true">.</span></span>`;
}

function productOverview({ name, product }) {
  return `<section class="product-overview" id="details" tabindex="-1" aria-labelledby="details-title">
    <div class="product-spread">
      <header class="product-heading">
        <p class="product-label">Inside ${appWordmark(name)}</p>
        <h2 id="details-title">${product.title.map(line => `<span>${line}</span>`).join(' ')}</h2>
      </header>
      <dl class="product-features">${product.features.map(feature => `
        <div><dt>${feature.title}</dt><dd>${feature.text}</dd></div>`).join('')}</dl>
    </div>
  </section>`;
}

export function storeLinks(stores, rootPrefix = './') {
  return stores.map(({ platform, status, label, href }) => `
    <a class="store-option" href="${href}" tabindex="0">
      <span class="store-medallion" aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false"><use href="${rootPrefix}assets/store-marks.svg#${platform.toLowerCase()}"></use></svg>
      </span>
      <span class="store-caption">
        <span class="store-platform">${status ? platform + ' · ' + status : platform}</span>
        <span class="store-destination"><span class="store-name">${label}</span><span class="store-arrow" aria-hidden="true">↗</span></span>
      </span>
    </a>`).join('');
}

function productAccess({ name, product, accessVerb }, rootPrefix) {
  return `<footer id="story-links" class="study-close" tabindex="-1" aria-labelledby="access-title">
    <div class="product-release">
      <div class="release-copy">
        <h2 id="access-title">${accessVerb} ${appWordmark(name)}</h2>
        <p>${product.availability}</p>
      </div>
      <nav class="download-options store-links" aria-label="${name} store links and availability">${storeLinks(product.stores, rootPrefix)}
      </nav>
    </div>
    <div class="product-colophon">
      <nav class="product-resources" aria-label="${name} resources">
        <a href="${rootPrefix}${name.toLowerCase()}/get/">Get the app</a>
        ${product.resources.map(resource => `<a href="${rootPrefix}${resource.href}">${resource.label}</a>`).join('')}
      </nav>
      <a class="study-return" href="${rootPrefix}">Back to the collection <span aria-hidden="true">↩</span></a>
    </div>
  </footer>`;
}

// These sections are also printed in the static product documents.
export function productDetails(app, rootPrefix = './') {
  return productOverview(app) + '\n' + productAccess(app, rootPrefix);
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

export function renderStory(appId, container, rootPrefix = './') {
  const chapter = chapters[appId];
  if (!chapter) {
    container.replaceChildren();
    delete container.dataset.product;
    return;
  }
  const opening = chapter.opening();
  if (container.dataset.product !== appId || !container.querySelector('.product-overview')) {
    container.innerHTML = productDetails(chapter, rootPrefix);
    container.dataset.product = appId;
  }
  container.querySelector('.study-material')?.remove();
  container.prepend(opening);
  // Carry a completed example into the existing editorial spread. Undo and
  // replay restore the same copy visitors see in the static document.
  const lines = container.querySelectorAll('#details-title span');
  const features = container.querySelectorAll('.product-features > div');
  function showResult(index, feature = chapter.product.features[index], title = chapter.product.title) {
    lines.forEach((line, i) => { line.textContent = title[i]; });
    features[index].querySelector('dt').textContent = feature.title;
    const description = features[index].querySelector('dd');
    description.textContent = feature.text;
    if (feature.action) description.append(feature.action);
  }
  const scene = chapter.mount(opening, showResult);
  const entries = watchEditorialEntries(container);
  return {
    ...scene,
    destroy() {
      entries?.disconnect();
      scene.destroy();
    },
  };
}
