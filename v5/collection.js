import { mountFabric } from './fabric.js';
import { appWordmark, chapters as apps, renderStory, storeLinks } from './stories.js';
import { createSound } from './sound.js';

const home = document.querySelector('.collection-view');
const story = document.querySelector('.story-view');
const cover = document.querySelector('.story-cover');
const photo = document.querySelector('.cover-photo');
const content = document.querySelector('#story-content');
const heading = document.querySelector('#story-title');
const coverStores = document.querySelector('.cover-stores');
const masthead = document.querySelector('.masthead');
const browserTheme = document.querySelector('meta[name="theme-color"]');
const collectionTheme = browserTheme.content;
const studioLink = document.querySelector('.studio-site');
const closeStory = document.querySelector('.close-story');
const menuButton = document.querySelector('.index-toggle');
const menu = document.querySelector('.index-sheet');
const plates = [...document.querySelectorAll('.object')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const tune = createSound(document.querySelectorAll('.sound-switch'));
const fabric = mountFabric(document.querySelector('.fabric'), document.querySelector('.fabric-stage'));
let active = null;
let storyMotion;
let last = null;
let ticket = 0;
let transition;
let arrival;
let flightPlate;
let previewed = null;
let hovered = null;
let focused = null;
let readingBoundary = 0;
let lastPointerType = '';
const coarsePointer = matchMedia('(pointer: coarse)');
const worldImages = new Map();

function warmCover(id) {
  const cached = worldImages.get(id);
  if (cached) return cached;
  const image = new Image();
  image.decoding = 'async';
  image.src = 'assets/' + id + '-world.webp';
  const ready = image.decode().catch(() => worldImages.delete(id));
  const coverImage = { image, ready };
  worldImages.set(id, coverImage);
  return coverImage;
}

function showCover(id) {
  const { image, ready } = warmCover(id);
  photo.classList.toggle('awaiting-photo', !image.complete);
  photo.style.backgroundImage = 'url("' + image.src + '")';
  ready.then(() => {
    if (active === id) photo.classList.remove('awaiting-photo');
  });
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
  plate.addEventListener('focus', () => {
    if (!home.classList.contains('pointer-input')) { focused = plate; preview(plate); }
  });
  plate.addEventListener('blur', () => { focused = null; preview(hovered); });
}
// WebKit can mark a programmatically restored link as focus-visible after a tap.
// Keep the focus destination for navigation, and track how the reader got there.
document.addEventListener('pointerdown', event => {
  lastPointerType = event.pointerType;
  home.classList.add('pointer-input');
  const link = event.target.closest('.object, .index-item');
  if (link) warmCover(link.hash.slice(1));
}, { capture: true, passive: true });
document.addEventListener('keydown', () => {
  lastPointerType = '';
  home.classList.remove('pointer-input');
}, { capture: true });
home.addEventListener('pointermove', event => {
  if (event.pointerType !== 'touch' && !reduce.matches) {
    const bounds = home.getBoundingClientRect();
    fabric.aim((event.clientX - bounds.left) * 2 / bounds.width - 1, (event.clientY - bounds.top) * 2 / bounds.height - 1);
  }
}, { passive: true });
home.addEventListener('pointerleave', () => fabric.aim(0, 0));

function setReadingBar(reading) {
  masthead.classList.toggle('reading', reading);
  browserTheme.content = active ? getComputedStyle(masthead).getPropertyValue('--bar-color').trim() : collectionTheme;
}

function updateScroll() {
  if (!active) return;
  const reading = window.scrollY >= readingBoundary;
  if (reading !== masthead.classList.contains('reading')) setReadingBar(reading);
}
function measureCover() {
  if (!active) return;
  readingBoundary = cover.offsetHeight - masthead.offsetHeight - .5;
  updateScroll();
}
const coverSize = new ResizeObserver(measureCover);
coverSize.observe(cover);
coverSize.observe(masthead);
window.addEventListener('scroll', updateScroll, { passive: true });
window.addEventListener('resize', () => {
  if (previewed) { const previous = previewed; previewed = null; preview(previous); }
}, { passive: true });
reduce.addEventListener('change', () => {
  if (reduce.matches) {
    transition?.skipTransition();
    arrival?.cancel();
    home.classList.remove('arriving');
    menu.classList.remove('index-motion');
  }
  updateScroll();
});

function display(app, moveFocus) {
  storyMotion?.destroy();
  storyMotion = null;
  active = app;
  hovered = null;
  focused = null;
  preview(null);
  fabric.aim(0, 0);
  home.hidden = Boolean(app);
  story.hidden = !app;
  studioLink.hidden = Boolean(app);
  closeStory.hidden = !app;
  if (app) {
    const item = apps[app];
    last = app;
    document.body.dataset.app = app;
    document.title = item.name + ' · The Everyday Collection · gLitCh Labs';
    heading.innerHTML = appWordmark(item.name);
    cover.querySelector('.cover-intro').textContent = item.product.heroIntro;
    coverStores.setAttribute('aria-label', item.name + ' downloads');
    coverStores.innerHTML = storeLinks(item.product.stores);
    showCover(app);
    storyMotion = renderStory(app, content);
    if (moveFocus) heading.focus({ preventScroll: true });
  } else {
    delete document.body.dataset.app;
    document.title = 'The Everyday Collection · gLitCh Labs';
    content.replaceChildren();
    if (moveFocus && last) document.getElementById(last).focus({ preventScroll: true });
  }
  for (const link of menu.querySelectorAll('.index-item')) {
    if (link.hash === '#' + app) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  setReadingBar(false);
  window.scrollTo({ top: 0, behavior: 'instant' });
  measureCover();
  tune(app);
}

function clearFlight() {
  flightPlate?.style.removeProperty('view-transition-name');
  flightPlate = null;
  const style = document.documentElement.style;
  style.removeProperty('--approach-x');
  style.removeProperty('--approach-y');
  style.removeProperty('--approach-scale');
}

// Give the collection emblem its own snapshot on the way out or the way back.
function framePlate(id, nearCover) {
  flightPlate = document.querySelector('#' + id + ' .object-art');
  const rect = flightPlate.getBoundingClientRect();
  const subjectX = innerWidth * (innerWidth > innerHeight ? .68 : .55);
  const subjectY = innerHeight * .42;
  const style = document.documentElement.style;
  style.setProperty('--approach-x', (nearCover ? (subjectX - rect.left - rect.width / 2) * .42 : 0) + 'px');
  style.setProperty('--approach-y', (nearCover ? (subjectY - rect.top - rect.height / 2) * .42 : 14) + 'px');
  style.setProperty('--approach-scale', nearCover ? '1.55' : '1.08');
  flightPlate.style.viewTransitionName = 'selected-plate';
}

function route(moveFocus, animate = moveFocus) {
  const key = location.hash.slice(1);
  const app = Object.hasOwn(apps, key) ? key : null;
  const from = active;
  const fromIndex = menu.open;
  const nearCover = window.scrollY < window.innerHeight * .5;
  const serial = ++ticket;
  transition?.skipTransition();
  transition = null;
  arrival?.cancel();
  arrival = null;
  clearFlight();
  home.classList.remove('arriving');
  const apply = () => {
    if (ticket !== serial) return;
    if (menu.open) {
      menu.classList.remove('index-motion');
      menu.close();
    }
    display(app, moveFocus);
  };
  if (!animate || active === app || reduce.matches) {
    apply();
    return;
  }
  if (coarsePointer.matches || lastPointerType === 'touch' || !document.startViewTransition) {
    // A phone only needs to composite the incoming title or emblem. The long
    // chapter can change immediately without taking snapshots of both pages.
    apply();
    const element = app ? cover.querySelector('.cover-type') : last && document.querySelector('#' + last + ' .object-seat');
    arrival = element?.animate([
      { opacity: .78, transform: app ? 'translateY(8px)' : 'translateY(-3px) scale(1.035)' },
      { opacity: 1, transform: 'none' },
    ], { duration: 240, easing: 'cubic-bezier(.2,.7,.25,1)' });
    return;
  }
  if (!fromIndex && !from && app) framePlate(app, true);
  transition = document.startViewTransition(() => {
    apply();
    if (ticket === serial && !fromIndex && from && !app) framePlate(from, nearCover);
  });
  // Replacing a route during a transition intentionally rejects ready.
  transition.ready.catch(() => {});
  function finish() {
    if (ticket !== serial) return;
    clearFlight();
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
  route(true, event.detail > 0);
});
window.addEventListener('hashchange', () => route(true));
menuButton.addEventListener('click', event => {
  menu.classList.toggle('index-motion', event.detail > 0 && !reduce.matches);
  menu.showModal();
  menuButton.setAttribute('aria-expanded', 'true');
  preview(null);
  menu.querySelector('.index-close').focus();
});
menu.querySelector('.index-close').addEventListener('click', event => {
  menu.classList.toggle('index-motion', event.detail > 0 && !reduce.matches);
  menu.close();
});
menu.addEventListener('cancel', () => menu.classList.remove('index-motion'));
menu.addEventListener('close', () => menuButton.setAttribute('aria-expanded', String(menu.open)));
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && active && !menu.open && !event.defaultPrevented) closeStory.click();
});
document.querySelector('.read-story').addEventListener('click', event => {
  const immediate = event.detail === 0 || reduce.matches;
  const opening = content.querySelector('.study-material');
  const firstHeading = opening && document.getElementById(opening.getAttribute('aria-labelledby'));
  if (firstHeading) { firstHeading.tabIndex = -1; firstHeading.focus({ preventScroll: true }); }
  if (!storyMotion?.enter(immediate)) {
    const start = window.scrollY + content.getBoundingClientRect().top - masthead.offsetHeight;
    window.scrollTo({ top: start, behavior: immediate ? 'instant' : 'smooth' });
  }
});
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
document.documentElement.classList.add('interactive');
route(false);
if (!active && !reduce.matches) {
  home.classList.add('arriving');
  document.querySelector('.title-line:last-child').addEventListener('animationend', () => home.classList.remove('arriving'), { once: true });
  home.addEventListener('pointerdown', () => home.classList.remove('arriving'), { once: true });
  window.addEventListener('keydown', () => home.classList.remove('arriving'), { once: true });
}
