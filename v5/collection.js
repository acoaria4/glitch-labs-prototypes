import { mountFabric } from './fabric.js';
import { renderStory } from './stories.js';
import { createSound } from './sound.js';

const apps = {
  expenses: { name: 'Expenses', chapter: '01', material: 'Graphite & champagne', intro: 'Keep track of your own spending and find each person’s share.' },
  aura: { name: 'AURA', chapter: '02', material: 'Ivory & gold', intro: 'Read a Tamil astrology chart, one placement at a time.' },
  lumen: { name: 'Lumen', chapter: '03', material: 'Lacquer & gold leaf', intro: 'Revise in short quizzes and discover the reasoning behind each answer.' }
};
const home = document.querySelector('.collection-view');
const story = document.querySelector('.story-view');
const cover = document.querySelector('.story-cover');
const photo = document.querySelector('.cover-photo');
const content = document.querySelector('#story-content');
const heading = document.querySelector('#story-title');
const masthead = document.querySelector('.masthead');
const studioLink = document.querySelector('.studio-site');
const closeStory = document.querySelector('.close-story');
const menuButton = document.querySelector('.index-toggle');
const menu = document.querySelector('.index-sheet');
const plates = [...document.querySelectorAll('.object')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const tune = createSound(document.querySelectorAll('.sound-switch'));
const fabric = mountFabric(document.querySelector('.fabric'), document.querySelector('.fabric-stage'));
let active = null;
let last = null;
let ticket = 0;
let transition;
let flightPlate;
let previewed = null;
let hovered = null;
let focused = null;
let scrollFrame = 0;
let updateStory;
const worldImages = new Map();

function warmCover(id) {
  if (worldImages.has(id)) return;
  const image = new Image();
  image.src = 'assets/' + id + '-world.webp';
  worldImages.set(id, image);
}

function preview(plate) {
  if (active || menu.open || home.hidden) plate = null;
  if (plate === previewed) return;
  previewed = plate;
  if (!plate) { fabric.preview(null); tune(active); return; }
  warmCover(plate.id);
  const rect = plate.querySelector('.object-seat').getBoundingClientRect();
  const field = home.getBoundingClientRect();
  fabric.preview(plate.id, {
    x: (rect.left + rect.width * .52 - field.left) / field.width,
    y: (rect.top + rect.height * .71 - field.top) / field.height
  });
  tune(plate.id);
}

for (const plate of plates) {
  plate.href = '#' + plate.id;
  plate.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'touch') { hovered = plate; preview(hovered); }
  });
  plate.addEventListener('pointerleave', () => { hovered = null; preview(focused); });
  plate.addEventListener('focus', () => { focused = plate; preview(focused); });
  plate.addEventListener('blur', () => { focused = null; preview(hovered); });
}
home.addEventListener('pointermove', event => {
  if (event.pointerType !== 'touch' && !reduce.matches) {
    const bounds = home.getBoundingClientRect();
    fabric.aim((event.clientX - bounds.left) * 2 / bounds.width - 1, (event.clientY - bounds.top) * 2 / bounds.height - 1);
  }
}, { passive: true });
home.addEventListener('pointerleave', () => fabric.aim(0, 0));

function updateScroll() {
  scrollFrame = 0;
  if (!active) return;
  const height = cover.offsetHeight;
  const y = Math.max(0, window.scrollY);
  masthead.classList.toggle('reading', y > height - masthead.offsetHeight);
  if (!reduce.matches && y < height + 100) {
    photo.style.setProperty('--recede', Math.min(height, y) * .19 + 'px');
  }
  updateStory?.();
}
window.addEventListener('scroll', () => {
  if (active && !scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
}, { passive: true });
window.addEventListener('resize', () => {
  updateScroll();
  if (previewed) { const previous = previewed; previewed = null; preview(previous); }
}, { passive: true });
reduce.addEventListener('change', updateScroll);

function display(app, moveFocus) {
  active = app;
  hovered = null;
  focused = null;
  preview(null);
  fabric.aim(0, 0);
  home.hidden = Boolean(app);
  story.hidden = !app;
  studioLink.hidden = Boolean(app);
  closeStory.hidden = !app;
  masthead.classList.remove('reading');
  if (app) {
    const item = apps[app];
    last = app;
    document.body.dataset.app = app;
    document.title = item.name + ' · The Everyday Collection · gLitCh Labs';
    document.querySelector('.cover-kicker').textContent = item.chapter + '　/　' + item.material;
    heading.textContent = item.name;
    cover.querySelector('.cover-intro').textContent = item.intro;
    photo.style.backgroundImage = 'url("assets/' + app + '-world.webp")';
    photo.style.removeProperty('--recede');
    updateStory = renderStory(app, content);
    if (moveFocus) heading.focus({ preventScroll: true });
  } else {
    updateStory = null;
    delete document.body.dataset.app;
    document.title = 'The Everyday Collection · gLitCh Labs';
    content.replaceChildren();
    if (moveFocus && last) document.getElementById(last).focus({ preventScroll: true });
  }
  for (const link of menu.querySelectorAll('.index-item')) {
    if (link.hash === '#' + app) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
  updateScroll();
  tune(app);
}

function route(animate) {
  const key = location.hash.slice(1);
  const app = Object.hasOwn(apps, key) ? key : null;
  const serial = ++ticket;
  if (menu.open) menu.close();
  transition?.skipTransition();
  transition = null;
  flightPlate?.style.removeProperty('view-transition-name');
  flightPlate = null;
  const apply = () => { if (ticket === serial) display(app, animate); };
  if (!animate || active === app || reduce.matches || !document.startViewTransition) {
    apply();
    return;
  }
  // Isolate the chosen plate from the dissolving collection for its approach.
  const moving = !active && app ? document.querySelector('#' + app + ' .object-art') : null;
  if (moving) {
    const rect = moving.getBoundingClientRect();
    const targetX = innerWidth * (innerWidth > innerHeight ? .68 : .55);
    document.documentElement.style.setProperty('--approach-x', (targetX - rect.left - rect.width / 2) * .45 + 'px');
    document.documentElement.style.setProperty('--approach-y', (innerHeight * .42 - rect.top - rect.height / 2) * .45 + 'px');
    moving.style.viewTransitionName = 'selected-plate';
    flightPlate = moving;
  }
  transition = document.startViewTransition(apply);
  // Replacing a route during a transition intentionally rejects ready.
  transition.ready.catch(() => {});
  function finish() {
    if (ticket !== serial) return;
    flightPlate?.style.removeProperty('view-transition-name');
    flightPlate = null;
    transition = null;
  }
  transition.finished.then(finish, finish);
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const key = link.hash.slice(1);
  if (key !== 'collection' && !Object.hasOwn(apps, key)) return;
  event.preventDefault();
  if (link.hash !== location.hash) history.pushState(null, '', link.hash);
  route(true);
});
window.addEventListener('hashchange', () => route(true));
menuButton.addEventListener('click', () => {
  menu.showModal();
  menuButton.setAttribute('aria-expanded', 'true');
  preview(null);
  menu.querySelector('.index-close').focus();
});
menu.querySelector('.index-close').addEventListener('click', () => menu.close());
menu.addEventListener('close', () => menuButton.setAttribute('aria-expanded', 'false'));
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && active && !menu.open && !event.defaultPrevented) closeStory.click();
});
document.querySelector('.read-story').addEventListener('click', () => {
  const firstHeading = content.querySelector('h2,h3');
  if (firstHeading) { firstHeading.tabIndex = -1; firstHeading.focus({ preventScroll: true }); }
  content.scrollIntoView({ behavior: reduce.matches ? 'instant' : 'smooth', block: 'start' });
});
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
document.documentElement.classList.add('interactive');
route(false);
if (!active && !reduce.matches) {
  home.classList.add('arriving');
  document.querySelector('.collection-title').addEventListener('animationend', () => home.classList.remove('arriving'), { once: true });
  home.addEventListener('pointerdown', () => home.classList.remove('arriving'), { once: true });
}
