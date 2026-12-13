import { expensesProduct } from './products/expenses.js';
import { auraProduct } from './products/aura.js';
import { lumenProduct } from './products/lumen.js';

export const PUBLIC_BASE = 'https://acoaria4.github.io/glitch-labs-prototypes/v5/';
export const PHONE_COVER_MEDIA = '(max-width: 600px) and (max-aspect-ratio: 1/1)';

export function coverAsset(id, phone) {
  return 'assets/' + id + '-world' + (phone ? '-1050' : '') + '.webp';
}

export function installCodeAsset(id, store) {
  return 'assets/install-codes/' + id + '-' + store.platform.toLowerCase() + '.svg';
}

export const products = {
  expenses: {
    storyAction: 'Print a receipt',
    name: 'Expenses', accessVerb: 'Get', category: 'Spending & bill splits', product: expensesProduct,
    theme: '#141216', imageAlt: 'Expenses by gLitCh Labs. A dark ledger carries the brass Expenses emblem.',
  },
  aura: {
    storyAction: 'Explore the lunar month',
    name: 'AURA', accessVerb: 'Try', category: 'Birth charts & Tamil calendar', product: auraProduct,
    theme: '#28151d', imageAlt: 'AURA by gLitCh Labs. Gold rings circle an ivory crescent on plum velvet.',
  },
  lumen: {
    storyAction: 'Try an optics question',
    name: 'Lumen', accessVerb: 'Try', category: 'Quizzes for Grades 9–12', product: lumenProduct,
    theme: '#321020', imageAlt: 'Lumen by gLitCh Labs. A ruby-bound book opens onto ivory and blue pages.',
  },
};

export function pageMetadata(id = null, base = PUBLIC_BASE) {
  const app = products[id];
  const collectionTitle = 'The Everyday Collection · gLitCh Labs';
  return {
    title: app ? app.name + ' · ' + collectionTitle : collectionTitle,
    description: app ? app.product.heroIntro : 'Explore Expenses, AURA and Lumen from gLitCh Labs, or create an invitation website or a personal wish with Velvett.',
    url: new URL(app ? id + '/' : './', base).href,
    image: new URL('assets/share/' + (app ? id : 'collection') + '.jpg', base).href,
    imageAlt: app ? app.imageAlt : 'Expenses, AURA and Lumen on dark satin. gLitCh Labs: Small by choice. Thoughtful by nature.',
    theme: app ? app.theme : '#171411',
  };
}
