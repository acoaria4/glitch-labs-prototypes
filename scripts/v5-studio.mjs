import { products } from '../v5/page-meta.js';
import { appWordmark } from '../v5/stories.js';
import { shell } from './v5-shell.mjs';

const principles = [
  ['Silence', 'Not emptiness — the deliberate removal of distraction so people can focus on what matters.'],
  ['Clarity', 'Interfaces should communicate themselves. You should sense what something is, where it belongs, and when you need it.'],
  ['Balance', 'Beauty should never reduce usability. Functionality should never diminish elegance. Every decision seeks equilibrium.'],
  ['Restraint', 'Every feature, colour, animation, and component must justify itself. If it doesn’t improve understanding, confidence, or delight — it doesn’t belong.'],
  ['Calm', 'Attention is precious. Interfaces should guide it intentionally rather than constantly demand it. Calm creates confidence.'],
  ['Belonging', 'People should feel at home. Information belongs where it’s expected. Products adapt to people — not the other way around.'],
];

const productIntroductions = {
  expenses: 'brings clarity to spending.',
  aura: 'presents Vedic astrology thoughtfully.',
  lumen: 'makes room for regular school revision.',
};

function studioMast(label, title, intro, action = '') {
  return `<header class="studio-intro" id="content">
    <div class="studio-intro-inner">
      <p class="studio-kicker">${label}</p>
      <h1>${title}</h1>
      <p class="studio-lead">${intro}</p>${action ? '\n      ' + action : ''}
    </div>
  </header>`;
}

function aboutPage() {
  const intro = studioMast('About the studio', 'Small by choice.<br><em>Thoughtful by nature.</em>', 'gLitCh Labs builds focused, privacy-minded software. These six principles shape the way our products look, feel, and work.');
  const entries = principles.map(([name, description], index) => `
    <li class="studio-principle">
      <h2 id="topic-${index + 1}">${name}</h2>
      <p>${description}</p>
    </li>`).join('');
  const apps = Object.entries(products).map(([id, {name}]) => `
    <li><a class="studio-product-link" href="${id}/">
      <span class="studio-product-name">${appWordmark(name)}</span>
      <span class="studio-product-intro">${productIntroductions[id]}</span>
      <span class="studio-arrow" aria-hidden="true">→</span>
    </a></li>`).join('');
  return `<main id="main-content" class="studio-editorial studio-about" tabindex="-1">
    ${intro}
    <div class="studio-sheet">
      <ol class="studio-principles" aria-label="Studio principles">${entries}</ol>
    </div>
    <section class="studio-index" aria-labelledby="topic-7">
      <h2 id="topic-7">Meet the products</h2>
      <ul class="studio-product-list">${apps}</ul>
      <a class="studio-text-link" href="contact.html">Get in touch with the studio <span aria-hidden="true">→</span></a>
    </section>
  </main>`;
}

function contactPage() {
  const intro = studioMast('Contact the studio', 'Say <em>hello.</em>', 'Questions, feedback, or a collaboration in mind? Write to gLitCh Labs and we’ll get back when we can.',
    '<a class="studio-email" href="mailto:glitchlabsio@gmail.com">glitchlabsio@gmail.com <span aria-hidden="true">↗</span></a>');
  const links = Object.values(products).map(({name, product}) => {
    const resource = product.resources.find(item => item.label === 'Support');
    return `<li><a href="${resource.href}">
      <span>${appWordmark(name)} support</span><span class="studio-arrow" aria-hidden="true">→</span>
    </a></li>`;
  }).join('');
  return `<main id="main-content" class="studio-editorial studio-contact" tabindex="-1">
    ${intro}
    <div class="studio-sheet studio-help">
      <section aria-labelledby="topic-1">
        <h2 id="topic-1">Help with an app</h2>
        <p>Choose your product for troubleshooting, download information, and privacy resources.</p>
        <ul class="studio-support-links">${links}</ul>
      </section>
      <section aria-labelledby="topic-2">
        <h2 id="topic-2">Share useful details</h2>
        <p>For a product issue, include the app name, device model, operating system, and app version, along with what happened. Remove personal information from screenshots before sharing them.</p>
      </section>
    </div>
  </main>`;
}

export function studioPages() {
  const pages = [
    { path: 'about.html', title: 'About the studio · gLitCh Labs', description: 'Six principles guide the way gLitCh Labs builds focused, privacy-minded software.', body: aboutPage() },
    { path: 'contact.html', title: 'Contact the studio · gLitCh Labs', description: 'Contact gLitCh Labs about a collaboration, share feedback, or find support for Expenses, AURA and Lumen.', body: contactPage() },
  ];
  return pages.map(page => [page.path, shell({ ...page, styles: ['wordmarks.css', 'studio.css'] })]);
}
