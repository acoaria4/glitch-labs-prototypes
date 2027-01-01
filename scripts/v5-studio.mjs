import { products } from '../v5/page-meta.js';
import { appWordmark } from '../v5/stories.js';
import { shell, velvettUrl } from './v5-shell.mjs';

const productIntroductions = {
  expenses: 'Track your spending and split bills with friends.',
  aura: 'Explore your Vedic birth chart and the Tamil calendar.',
  lumen: 'Test what you remember with a short daily quiz.',
};

function aboutPage() {
  const apps = Object.entries(products).map(([id, {name}]) => `
      <li><a class="studio-product-link" href="${id}/" tabindex="0">
        <picture class="studio-product-art" aria-hidden="true">
          <source media="(max-width: 40rem)" srcset="assets/${id}-288.webp" width="288" height="288">
          <img src="assets/${id}-world-1050.webp" width="1050" height="591" loading="lazy" fetchpriority="low" decoding="async" alt="">
        </picture>
        <span class="studio-product-name">${appWordmark(name)}</span>
        <span class="studio-product-intro">${productIntroductions[id]}</span>
        <span class="studio-arrow" aria-hidden="true">→</span>
      </a></li>`).join('');
  return `<main id="main-content" class="studio-editorial studio-about" tabindex="-1">
    <header class="about-cover" id="content">
      <div class="about-intro">
        <p class="studio-kicker">About the studio</p>
        <h1>What we<br><em>leave out.</em></h1>
        <div class="about-choices">
          <p id="topic-1"><strong>The timer.</strong> Lumen’s unranked Daily Spark gives you time to think through a tricky question.</p>
          <p id="topic-4"><strong>The sign-in screen.</strong> You can start a personal ledger in Expenses without an account.</p>
          <p id="topic-5"><strong>The same form twice.</strong> Save a birth chart in AURA and come back to it without entering your details again.</p>
        </div>
      </div>
      <div class="notebook-still" aria-hidden="true">
        <div class="studio-notebook"></div>
      </div>
    </header>
    <section class="studio-principles" aria-labelledby="principles-title">
      <div class="principles-intro">
        <h2 id="principles-title">From the <em>notebook.</em></h2>
        <p>At gLitCh Labs, we start with an everyday question. A good answer gives us a reason to build.</p>
      </div>
      <ul class="principles-list">
        <li><h3 id="topic-2">What did lunch cost me?</h3>
          <p>You picked up the bill for the whole table. In Expenses, we keep your share separate from what your friends owe you.</p></li>
        <li><h3 id="topic-3">Was that a lucky guess?</h3>
          <p>In Lumen, we explain every answer, even the ones you got right. You can check your reasoning while the question is fresh.</p></li>
        <li><h3 id="topic-6">What would I write by hand?</h3>
          <p>We made room for a letter in a Velvett wish. Pair your words with a photo of a moment only the two of you remember.</p></li>
      </ul>
    </section>
    <section class="studio-index" aria-labelledby="topic-7">
      <div class="studio-index-head"><h2 id="topic-7">Meet the <em>products</em></h2>
        <a class="studio-text-link" href="contact.html">Get in touch with the studio <span aria-hidden="true">→</span></a></div>
      <ul class="studio-product-list">${apps}
      <li><a class="studio-velvett" href="${velvettUrl}" tabindex="0">
        <span class="studio-product-art" aria-hidden="true">
          <img src="assets/velvett-initial.svg" width="64" height="64" loading="lazy" decoding="async" alt="">
        </span>
        <span class="studio-product-name"><span class="velvett-mark">Velvett</span></span>
        <span class="studio-product-intro">Create an invitation website or send a personal wish.</span>
        <span class="studio-arrow" aria-hidden="true">↗</span>
      </a></li>
      </ul>
    </section>
  </main>`;
}

function contactPage() {
  const links = Object.entries(products).map(([id, {name, product}]) => {
    const resource = product.resources.find(item => item.label === 'Support');
    return `<li><a href="${resource.href}">
        <img src="assets/${id}-288.webp" width="48" height="48" alt="">
        <span>${appWordmark(name)} support</span><span class="studio-arrow" aria-hidden="true">→</span>
      </a></li>`;
  }).join('');
  return `<main id="main-content" class="studio-editorial studio-contact" tabindex="-1">
    <header class="contact-desk" id="content"><div class="studio-letter">
      <div class="letter-message">
        <p class="studio-kicker">Contact the studio</p>
        <h1>Say <em>hello.</em></h1>
        <p class="studio-lead">Questions, feedback, or a collaboration in mind? Write to gLitCh Labs and we’ll get back when we can.</p>
      </div>
      <div class="letter-address">
        <div class="studio-postage" aria-hidden="true"></div>
        <a class="studio-email" href="mailto:hello@theglitchlabs.com">hello@theglitchlabs.com <span aria-hidden="true">↗</span></a>
      </div>
    </div></header>
    <div class="studio-help">
      <section class="studio-support" aria-labelledby="topic-1">
        <h2 id="topic-1">Help with <em>an app</em></h2>
        <p>Choose your product for troubleshooting, download information, and privacy resources.</p>
        <ul class="studio-support-links">${links}</ul>
      </section>
      <section class="studio-issue" aria-labelledby="topic-2">
        <h2 id="topic-2">Share useful details</h2>
        <p>For a product issue, include the app name, device model, operating system, and app version, along with what happened. Remove personal information from screenshots before sharing them.</p>
      </section>
    </div>
  </main>`;
}

export function studioPages() {
  const pages = [
    { path: 'about.html', title: 'About the studio · gLitCh Labs', description: 'Meet gLitCh Labs and see how everyday questions shape Expenses, AURA, Lumen and Velvett.', body: aboutPage() },
    { path: 'contact.html', title: 'Contact the studio · gLitCh Labs', description: 'Contact gLitCh Labs about a collaboration, share feedback, or find support for Expenses, AURA and Lumen.', body: contactPage() },
  ];
  return pages.map(page => [page.path, shell({ ...page, styles: ['wordmarks.css', 'studio.css'] })]);
}
