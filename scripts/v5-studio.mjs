import { products } from '../v5/page-meta.js';
import { appWordmark } from '../v5/stories.js';
import { shell, velvettLink } from './v5-shell.mjs';

const principles = [
  ['Silence', 'Not emptiness — the deliberate removal of distraction so people can focus on what matters.'],
  ['Clarity', 'Interfaces should communicate themselves. You should sense what something is, where it belongs, and when you need it.'],
  ['Balance', 'Beauty should never reduce usability. Functionality should never diminish elegance. Every decision seeks equilibrium.'],
  ['Restraint', 'Every feature, colour, animation, and component must justify itself. If it doesn’t improve understanding, confidence, or delight — it doesn’t belong.'],
  ['Calm', 'Attention is precious. Interfaces should guide it intentionally rather than constantly demand it. Calm creates confidence.'],
  ['Belonging', 'People should feel at home. Information belongs where it’s expected. Products adapt to people — not the other way around.'],
];

const productIntroductions = {
  expenses: 'Track your spending and split bills with friends.',
  aura: 'Explore your Vedic birth chart and the Tamil calendar.',
  lumen: 'Test what you remember with a short daily quiz.',
};

function aboutPage() {
  const entries = principles.map(([name, description], index) => `
      <li><h3 id="topic-${index + 1}">${name}</h3><p>${description}</p></li>`).join('');
  const apps = Object.entries(products).map(([id, {name}]) => `
      <li><a class="studio-product-link" href="${id}/">
        <span class="studio-product-art" aria-hidden="true"><img src="assets/${id}-world-1050.webp" width="1050" height="591" loading="lazy" alt=""></span>
        <span class="studio-product-name">${appWordmark(name)}</span>
        <span class="studio-product-intro">${productIntroductions[id]}</span>
        <span class="studio-arrow" aria-hidden="true">→</span>
      </a></li>`).join('');
  return `<main id="main-content" class="studio-editorial studio-about" tabindex="-1">
    <header class="about-cover" id="content">
      <div class="about-intro">
        <p class="studio-kicker">About the studio</p>
        <h1>Small by choice.<br><em>Thoughtful by nature.</em></h1>
        <p class="studio-lead">gLitCh Labs builds focused, privacy-minded software.</p>
      </div>
      <div class="notebook-still" aria-hidden="true">
        <div class="studio-notebook"></div>
      </div>
    </header>
    <section class="studio-principles" aria-labelledby="principles-title">
      <div class="principles-intro">
        <h2 id="principles-title">Our <em>principles.</em></h2>
        <p>These six principles shape the way our products look, feel, and work.</p>
      </div>
      <ol class="principles-list">${entries}</ol>
    </section>
    <section class="studio-index" aria-labelledby="topic-7">
      <div class="studio-index-head"><h2 id="topic-7">Meet the <em>products</em></h2>
        <a class="studio-text-link" href="contact.html">Get in touch with the studio <span aria-hidden="true">→</span></a></div>
      <ul class="studio-product-list">${apps}</ul>
      ${velvettLink('studio-velvett', `
          <span>Create an invitation website, collect RSVPs, or send someone a personal wish with a letter and photos.</span>`)}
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
        <a class="studio-email" href="mailto:glitchlabsio@gmail.com">glitchlabsio@gmail.com <span aria-hidden="true">↗</span></a>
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
    { path: 'about.html', title: 'About the studio · gLitCh Labs', description: 'Meet the studio behind Expenses, AURA, Lumen and Velvett, and the six principles that guide our work.', body: aboutPage() },
    { path: 'contact.html', title: 'Contact the studio · gLitCh Labs', description: 'Contact gLitCh Labs about a collaboration, share feedback, or find support for Expenses, AURA and Lumen.', body: contactPage() },
  ];
  return pages.map(page => [page.path, shell({ ...page, styles: ['wordmarks.css', 'studio.css'] })]);
}
