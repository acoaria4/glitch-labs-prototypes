import { products } from '../v5/page-meta.js';
import { appWordmark } from '../v5/stories.js';
import { shell, velvettLink } from './v5-shell.mjs';

const principles = [
  ['Silence', 'We left the timer out of Lumen’s unranked Daily Spark. Take as long as you need on a difficult question.'],
  ['Clarity', 'Expenses keeps the balance for a trip with friends separate from your personal spending. You can see who owes what at a glance.'],
  ['Balance', 'Lumen keeps Daily Spark to ten questions and explains each answer. Even a short quiz leaves room to learn from a mistake.'],
  ['Restraint', 'You can keep a personal ledger in Expenses without an account. Sign in when you want to sync devices or share a group.'],
  ['Calm', 'Save a birth chart in AURA and come back to it another day. You won’t need to enter the birth details again.'],
  ['Belonging', 'A letter in your own words and a few favourite photos make a Velvett wish personal.'],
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
        <p>Six choices that show how we work, from the length of a quiz to the way we split a bill.</p>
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
    { path: 'about.html', title: 'About the studio · gLitCh Labs', description: 'Meet the studio behind Expenses, AURA, Lumen and Velvett, and the six principles that guide our work.', preloadImage: 'assets/collection-satin.webp', body: aboutPage() },
    { path: 'contact.html', title: 'Contact the studio · gLitCh Labs', description: 'Contact gLitCh Labs about a collaboration, share feedback, or find support for Expenses, AURA and Lumen.', body: contactPage() },
  ];
  return pages.map(page => [page.path, shell({ ...page, styles: ['wordmarks.css', 'studio.css'] })]);
}
