import { mountFabric } from './fabric.js';
import { appWordmark, chapters as apps, renderStory, storeLinks } from './stories.js';
import { createSound } from './sound.js';
import { coverAsset, installCodeAsset, pageMetadata, PHONE_COVER_MEDIA } from './page-meta.js';

// Keep the initial document's relative links and assets stable across pushState.
const siteRoot = new URL('./', import.meta.url);
const publishedRoot = new URL(document.body.dataset.app ? '../' : './', document.querySelector('link[rel="canonical"]').href);
document.querySelector('base').href = new URL('./', location.href).href;
const routePaths = new Map([[siteRoot.pathname, null],
  ...Object.keys(apps).map(id => [new URL(id + '/', siteRoot).pathname, id]),
]);
function appAt(url) {
  if (url.origin !== siteRoot.origin) return undefined;
  return routePaths.get(url.pathname.replace(/\/index\.html$/, '/').replace(/\/?$/, '/'));
}

const home = document.querySelector('.collection-view');
const story = document.querySelector('.story-view');
const cover = document.querySelector('.story-cover');
const coverType = cover.querySelector('.cover-type');
const photo = document.querySelector('.cover-photo');
const content = document.querySelector('#story-content');
const coverStores = document.querySelector('.cover-stores');
const masthead = document.querySelector('.masthead');
const browserTheme = document.querySelector('meta[name="theme-color"]');
const collectionTheme = pageMetadata().theme;
const studioLink = document.querySelector('.studio-site');
const closeStory = document.querySelector('.close-story');
const menuButton = document.querySelector('.index-toggle');
const menu = document.querySelector('.index-sheet');
const scanToggle = document.querySelector('.scan-toggle');
const scanSheet = document.querySelector('#scan-sheet');
const desktopScan = matchMedia('(min-width: 960px) and (pointer: fine)');
const plates = [...document.querySelectorAll('.object')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const tune = createSound(document.querySelectorAll('.sound-switch'));
const fabric = mountFabric(document.querySelector('.fabric'), document.querySelector('.fabric-stage'));
let active = null;
let storyMotion;
let visit;
let visitNumber = Date.now();
const storyVisits = new Map();
const storyControls = 'button, input, select, a[href], #story-links, #details, #study-material-title, #lumen-answer-title';
let lastControl;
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
const phoneCover = matchMedia(PHONE_COVER_MEDIA);
const worldImages = new Map();

function warmCover(id) {
  const src = new URL(coverAsset(id, phoneCover.matches), siteRoot).href;
  const cached = worldImages.get(src);
  if (cached) return cached;
  const image = new Image();
  image.decoding = 'async';
  image.src = src;
  const ready = image.decode().catch(() => worldImages.delete(src));
  const coverImage = { image, ready };
  worldImages.set(src, coverImage);
  return coverImage;
}

function showCover(id) {
  const phone = phoneCover.matches;
  const { image, ready } = warmCover(id);
  // Reuse the exact emblem the browser chose for the collection. A slow
  // photograph should never hold up the title, links or navigation.
  const waiting = !image.complete || !image.naturalWidth;
  const emblem = document.querySelector('#' + id + ' .object-art');
  cover.style.setProperty('--cover-preview', waiting && emblem.naturalWidth ? `url("${emblem.currentSrc}")` : '');
  photo.classList.toggle('awaiting-photo', waiting);
  ready.then(() => {
    if (image.naturalWidth && active === id && phoneCover.matches === phone) photo.classList.remove('awaiting-photo');
  });
}
phoneCover.addEventListener('change', () => {
  if (active && photo.classList.contains('awaiting-photo')) showCover(active);
});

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
  const app = link && appAt(new URL(link.href));
  if (app) warmCover(app);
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
  // The title reaches the fixed header before the store links and the end of
  // the cover. Use layout offsets so the entrance animation can't shift it.
  readingBoundary = coverType.offsetTop - masthead.offsetHeight - 1;
  updateScroll();
}
const coverSize = new ResizeObserver(measureCover);
coverSize.observe(cover);
coverSize.observe(coverType);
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

function showImages(container) {
  for (const img of container.querySelectorAll('img[data-src]')) {
    if (img.dataset.srcset) {
      img.srcset = img.dataset.srcset;
      delete img.dataset.srcset;
    }
    img.src = img.dataset.src;
    delete img.dataset.src;
  }
}

function headingLevel(id, tag) {
  const current = document.getElementById(id);
  if (current.localName === tag) return current;
  const next = document.createElement(tag);
  for (const { name, value } of current.attributes) next.setAttribute(name, value);
  next.removeAttribute('aria-level');
  next.append(...current.childNodes);
  current.replaceWith(next);
  return next;
}

function setPageMetadata(app) {
  const { title, description, url, image, imageAlt } = pageMetadata(app, publishedRoot);
  document.title = title;
  document.querySelector('link[rel="canonical"]').href = url;
  for (const [selector, value] of [
    ['[name="description"], [property="og:description"], [name="twitter:description"]', description],
    ['[property="og:title"], [name="twitter:title"]', title],
    ['[property="og:url"]', url],
    ['[property="og:image"], [name="twitter:image"]', image],
    ['[property="og:image:alt"], [name="twitter:image:alt"]', imageAlt],
  ]) {
    for (const meta of document.querySelectorAll(selector)) meta.content = value;
  }
}

function goToFragment(moveFocus) {
  const target = document.getElementById(location.hash.slice(1));
  if (!target || target.closest('[hidden]')) return false;
  if (moveFocus) target.focus({ preventScroll: true });
  target.scrollIntoView({ behavior: 'instant' });
  return true;
}

// The Index takes focus before the visitor chooses a different story. Keep
// the last control in the chapter so Back can return to the same interaction.
story.addEventListener('focusin', event => {
  lastControl = event.target.closest(storyControls);
});

function captureVisit() {
  return {
    app: active,
    control: [...story.querySelectorAll(storyControls)].indexOf(lastControl),
    scene: storyMotion.capture(),
  };
}

function savedVisit() {
  return storyVisits.get(history.state?.studioVisit) ?? history.state?.story;
}

// popstate fires after the browser has moved to another entry. Keep each
// visit's place in memory, and persist it when leaving the document entirely.
window.addEventListener('pagehide', () => {
  if (storyMotion && visit === history.state?.studioVisit) {
    history.replaceState({ ...history.state, story: captureVisit() }, '');
  }
});

function display(app, moveFocus, initial) {
  // After in-page navigation only the new app should request art on rotation.
  if (!initial) document.querySelectorAll('[data-cover-preload]').forEach(link => link.remove());
  if (storyMotion) {
    storyVisits.set(visit, captureVisit());
    storyMotion.destroy();
  }
  storyMotion = null;
  lastControl = null;
  active = app;
  hovered = null;
  focused = null;
  preview(null);
  fabric.aim(0, 0);
  home.hidden = Boolean(app);
  story.hidden = !app;
  studioLink.hidden = Boolean(app);
  closeStory.hidden = !app;
  const pagePath = location.pathname + location.search;
  document.querySelector('.skip-link').href = pagePath + '#main-content';
  headingLevel('collection-title', app ? 'h2' : 'h1');
  const heading = headingLevel('story-title', app ? 'h1' : 'h2');
  let restored = false;
  if (app) {
    const item = apps[app];
    last = app;
    document.body.dataset.app = app;
    // Leave the server-rendered hero in place on a cold link, including any
    // download link the visitor has already focused while scripts were loading.
    if (!initial) {
      heading.innerHTML = appWordmark(item.name);
      cover.querySelector('.cover-intro').textContent = item.product.heroIntro;
      cover.querySelector('.story-action').textContent = item.storyAction;
      coverStores.setAttribute('aria-label', item.name + ' downloads');
      coverStores.innerHTML = storeLinks(item.product.stores, siteRoot.href);
      showCover(app);
    }
    storyMotion = renderStory(app, content, siteRoot.href);
    content.querySelector('[data-story-skip]').href = pagePath + '#story-links';
    visit = history.state?.studioVisit;
    if (!visit) {
      visit = ++visitNumber;
      history.replaceState({ ...history.state, studioVisit: visit }, '');
    }
    const saved = savedVisit();
    if (saved?.app === app) {
      storyMotion.restore(saved.scene);
      const control = story.querySelectorAll(storyControls)[saved.control] ?? heading;
      if (control.matches('h2')) control.tabIndex = -1;
      control.focus({ preventScroll: true });
      restored = true;
    } else if (moveFocus) heading.focus({ preventScroll: true });
  } else {
    delete document.body.dataset.app;
    showImages(home);
    content.replaceChildren();
    if (moveFocus && last) document.getElementById(last).focus({ preventScroll: true });
  }
  for (const link of menu.querySelectorAll('.index-item')) {
    if (appAt(new URL(link.href)) === app) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (!initial) setPageMetadata(app);
  setReadingBar(false);
  if (!restored && !goToFragment(moveFocus) && !initial) window.scrollTo({ top: 0, behavior: 'instant' });
  measureCover();
  tune(app);
}

// Chrome sends clicks to the root while the snapshots cover the page.
// Finish opening the product as soon as the pointer reaches its controls.
function yieldToMasthead(event) {
  if (event.target === document.documentElement && event.pointerType === 'mouse' &&
      !event.buttons && event.clientY <= masthead.offsetHeight) transition?.skipTransition();
}

function clearFlight() {
  document.removeEventListener('pointermove', yieldToMasthead);
  flightPlate?.classList.remove('flight-plate');
  flightPlate = null;
  document.documentElement.classList.remove('collection-flight');
  const style = document.documentElement.style;
  style.removeProperty('--approach-x');
  style.removeProperty('--approach-y');
  style.removeProperty('--approach-scale');
}

// Only the chosen app lends its emblem and wordmark to the transition.
function framePlate(id, nearCover) {
  flightPlate = document.getElementById(id);
  const rect = flightPlate.querySelector('.object-art').getBoundingClientRect();
  const subjectX = innerWidth * (innerWidth > innerHeight ? .68 : .55);
  const subjectY = innerHeight * .3;
  const style = document.documentElement.style;
  style.setProperty('--approach-x', (nearCover ? (subjectX - rect.left - rect.width / 2) * .22 : 0) + 'px');
  style.setProperty('--approach-y', (nearCover ? (subjectY - rect.top - rect.height / 2) * .42 : 14) + 'px');
  style.setProperty('--approach-scale', nearCover ? '1.22' : '1.08');
  flightPlate.classList.add('flight-plate');
}

let requestedApp;
function route(app, moveFocus, animate = moveFocus) {
  const initial = requestedApp === undefined;
  requestedApp = app;
  const from = active;
  const fromDialog = menu.open || scanSheet.open;
  // Back can reopen a saved receipt, moon phase or book below the hero.
  // The full stop should never fly to a title above the viewport.
  const saved = app && savedVisit();
  const restoringBelowCover = saved && saved.app === app && saved.scene.scrollY >= window.innerHeight * .5;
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
    if (scanSheet.open) scanSheet.close();
    if (menu.open) {
      menu.classList.remove('index-motion');
      menu.close();
    }
    display(app, moveFocus, initial);
  };
  if (!animate || active === app || reduce.matches || restoringBelowCover) {
    apply();
    return;
  }
  if (fromDialog || (from && app) || coarsePointer.matches || lastPointerType === 'touch' || !document.startViewTransition) {
    // Keep dialog dismissal out of the page snapshots. Switching the scrollbar
    // during Back from a modal can interrupt the native transition in WebKit.
    apply();
    const element = app ? coverType : last && document.querySelector('#' + last + ' .object-seat');
    arrival = element?.animate([
      { opacity: .78, transform: app ? 'translateY(8px)' : 'translateY(-3px) scale(1.035)' },
      { opacity: 1, transform: 'none' },
    ], { duration: 240, easing: 'cubic-bezier(.2,.7,.25,1)' });
    return;
  }
  // Only a collection-to-cover trip has a shared emblem and wordmark.
  if (nearCover) document.documentElement.classList.add('collection-flight');
  if (app) framePlate(app, true);
  if (app) document.addEventListener('pointermove', yieldToMasthead, { passive: true });
  transition = document.startViewTransition(() => {
    apply();
    if (ticket === serial && !app) framePlate(from, nearCover);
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
  const link = event.target.closest('a[href]');
  if (!link || event.defaultPrevented || link.target || link.hasAttribute('download') ||
      event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const url = new URL(link.href);
  const app = appAt(url);
  if (app === undefined || url.hash || url.search) return;
  event.preventDefault();
  if (url.href !== location.href) history.pushState(null, '', url);
  route(app, true, event.detail > 0);
});
function followLocation() {
  const url = new URL(location.href);
  const legacy = url.hash.slice(1);
  let app = appAt(url);
  if (app === undefined) return;
  if (!app && legacy === 'studio') {
    location.replace(new URL('about.html' + url.search, siteRoot));
    return;
  }
  if (Object.hasOwn(apps, legacy) || legacy === 'collection') {
    app = legacy === 'collection' ? null : legacy;
    const destination = new URL(app ? app + '/' : './', siteRoot);
    destination.search = url.search;
    history.replaceState(history.state, '', destination);
  }
  // Resolve legacy fragment redirects immediately, even in rapid succession.
  if (requestedApp !== app) route(app, true, !legacy);
  else if (active === app && location.hash) {
    // Native fragment links create a fresh history entry with no state.
    // Keep the same chapter visit when someone uses Skip to content.
    if (app && !history.state?.studioVisit) {
      history.replaceState({ ...history.state, studioVisit: visit }, '');
    }
    goToFragment(true);
  }
}
window.addEventListener('popstate', followLocation);
window.addEventListener('hashchange', () => {
  // Don't replay a restored visit or the native skip link. WebKit can fire
  // hashchange after the next Tab has already focused the first app.
  if (history.state?.studioVisit || location.hash === '#main-content') return;
  followLocation();
});
// Keep the hero light. Only request the two codes for the current app on demand.
function syncScanner() {
  if (!desktopScan.matches && scanSheet.open) {
    scanSheet.close();
    coverStores.querySelector('a')?.focus({ preventScroll: true });
  }
  scanToggle.hidden = !desktopScan.matches;
}
desktopScan.addEventListener('change', syncScanner);
syncScanner();
scanToggle.addEventListener('click', () => {
  const { name, product, accessVerb } = apps[active];
  scanSheet.querySelector('#scan-title').innerHTML = accessVerb + ' ' + appWordmark(name);
  scanSheet.querySelector('#scan-note').textContent = product.installNote;
  scanSheet.querySelector('.scan-codes').innerHTML = product.stores.map(store => `
    <a href="${store.href}" tabindex="0">
      <img src="${new URL(installCodeAsset(active, store), siteRoot)}" alt="QR code" width="188" height="188">
      <span class="store-destination">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><use href="${siteRoot}assets/store-marks.svg#${store.platform.toLowerCase()}"></use></svg>
        <span class="store-name">${store.label}</span>
        <span class="store-arrow" aria-hidden="true">↗</span>
      </span>
      <span class="store-platform">${[store.platform, store.status].filter(Boolean).join(' · ')}</span>
    </a>`).join('');
  scanSheet.showModal();
});
scanSheet.querySelector('.scan-close').addEventListener('click', () => scanSheet.close());
scanSheet.addEventListener('click', event => {
  if (event.target === scanSheet) scanSheet.close();
});

menuButton.addEventListener('click', event => {
  showImages(menu);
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
  if (event.key === 'Escape' && active && !menu.open && !scanSheet.open && !event.defaultPrevented) closeStory.click();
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
route(appAt(new URL(location.href)), false);
if (!active && !reduce.matches) {
  home.classList.add('arriving');
  document.querySelector('.title-line:last-child').addEventListener('animationend', () => home.classList.remove('arriving'), { once: true });
  home.addEventListener('pointerdown', () => home.classList.remove('arriving'), { once: true });
  window.addEventListener('keydown', () => home.classList.remove('arriving'), { once: true });
}
