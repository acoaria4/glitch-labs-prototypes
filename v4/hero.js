const collection = document.querySelector('.collection');
const world = document.querySelector('.world');
const canvas = document.querySelector('.collection-canvas');
const caption = document.querySelector('.collection-caption');
const panels = [...caption.querySelectorAll('.caption-panel')];
const status = document.querySelector('[role="status"]');
const apps = [...document.querySelectorAll('.app')];
const mists = [...document.querySelectorAll('.mist')];
const mistByApp = Object.fromEntries(mists.map(mist => [mist.dataset.app, mist]));
const lights = [...document.querySelectorAll('.selection-light')];
const anchors = Object.fromEntries(apps.map(app => [app.dataset.app, app.querySelector('.app-art')]));
const artRects = {};
const artworkBounds = Object.fromEntries(Object.entries(anchors).map(([id, art]) => {
  // Fit the visible plate inside the square anchor, keeping the source pixels.
  const [left, top, right, bottom] = art.dataset.bounds.split(' ').map(Number);
  const image = art.querySelector('img');
  const imageSize = Number(image.getAttribute('width'));
  const scale = 0.91 / Math.max(right - left, bottom - top);
  const width = (right - left) * scale;
  const height = (bottom - top) * scale;
  art.style.setProperty('--icon-scale', scale * imageSize);
  art.style.setProperty('--icon-center-x', `${(left + right) * 50 / imageSize}%`);
  art.style.setProperty('--icon-center-y', `${(top + bottom) * 50 / imageSize}%`);
  art.style.setProperty('--icon-mask', `url("${image.src}")`);
  return [id, {
    left: (1 - width) / 2,
    top: (1 - height) / 2,
    right: (1 + width) / 2,
    bottom: (1 + height) / 2,
  }];
}));
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let selected = null;
let pointerPreview = null;
let pointer = null;
let focusPreview = null;
let scene = null;
let disposed = false;

function updatePreview() {
  const preview = pointerPreview ?? focusPreview;
  for (const mist of mists) {
    mist.classList.toggle('is-selected', mist.dataset.app === selected);
    mist.classList.toggle('is-preview', mist.dataset.app === preview && preview !== selected);
  }
  updateScene();
}

function updateScene() {
  scene?.setState({ selected, preview: pointerPreview ?? focusPreview, pointer });
}

function setPointer(next) {
  if (pointer?.id === next?.id && pointer?.x === next?.x && pointer?.y === next?.y) return false;
  if (pointer && pointer.id !== next?.id) {
    const mist = mistByApp[pointer.id];
    mist.style.removeProperty('--mist-shift-x');
    mist.style.removeProperty('--mist-shift-y');
    const art = anchors[pointer.id];
    delete art.dataset.lit;
    art.style.removeProperty('--icon-light-x');
    art.style.removeProperty('--icon-light-y');
  }
  pointer = next;
  if (pointer) {
    const mist = mistByApp[pointer.id];
    const width = artRects[pointer.id].width;
    mist.style.setProperty('--mist-shift-x', `${pointer.x * Math.min(86, width * 0.37)}px`);
    mist.style.setProperty('--mist-shift-y', `${pointer.y * Math.min(72, width * 0.31)}px`);
    const art = anchors[pointer.id];
    art.style.setProperty('--icon-light-x', `${pointer.x * 24}%`);
    art.style.setProperty('--icon-light-y', `${pointer.y * 11}%`);
    art.dataset.lit = '';
  }
  return true;
}

function trackPointer(event, id) {
  const rect = artRects[id];
  if (id === selected || motion.matches || !rect?.width || !rect.height) return setPointer(null);
  const x = 2 * (event.clientX - rect.left) / rect.width - 1;
  const y = 2 * (event.clientY - rect.top) / rect.height - 1;
  return setPointer(Math.abs(x) <= 1 && Math.abs(y) <= 1 ? { id, x, y } : null);
}

function select(id) {
  const previous = selected;
  selected = id === selected ? null : id;
  const active = apps.find(app => app.dataset.app === selected);
  if (caption.contains(document.activeElement)) {
    const previousApp = apps.find(app => app.dataset.app === previous);
    (active ?? previousApp)?.focus({ preventScroll: true });
  }
  for (const app of apps) app.setAttribute('aria-pressed', String(app === active));
  for (const panel of panels) panel.inert = (panel.dataset.app ?? null) !== selected;
  status.textContent = active
    ? `${active.querySelector('.app-name').textContent} selected.`
    : 'App selection cleared.';
  world.dataset.selection = selected ?? '';
  if (pointer?.id === selected) setPointer(null);
  updatePreview();
}

for (const app of apps) {
  const id = app.dataset.app;
  app.addEventListener('click', event => {
    select(id);
    if (pointerPreview === id && event.detail > 0 && trackPointer(event, id)) updateScene();
  });
  app.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
    pointerPreview = id;
    trackPointer(event, id);
    updatePreview();
  });
  app.addEventListener('pointermove', event => {
    if (pointerPreview !== id || (event.pointerType !== 'mouse' && event.pointerType !== 'pen')) return;
    if (trackPointer(event, id)) updateScene();
  }, { passive: true });
  const leaveApp = () => {
    if (pointerPreview !== id) return;
    pointerPreview = null;
    setPointer(null);
    updatePreview();
  };
  app.addEventListener('pointerleave', leaveApp);
  app.addEventListener('pointercancel', leaveApp);
  app.addEventListener('focus', () => {
    if (!app.matches(':focus-visible')) return;
    focusPreview = id;
    updatePreview();
  });
  app.addEventListener('blur', () => {
    if (focusPreview !== id) return;
    focusPreview = null;
    updatePreview();
  });
}

document.addEventListener('click', event => {
  if (!selected || !(event.target instanceof Element)) return;
  if (!event.target.closest('.app') && !caption.contains(event.target)) select(null);
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !selected) return;
  select(null);
});

function positionLighting() {
  const stage = world.getBoundingClientRect();
  const intro = caption.getBoundingClientRect();
  for (const mist of mists) {
    const id = mist.dataset.app;
    const art = anchors[id].getBoundingClientRect();
    artRects[id] = art;
    const { left, right } = artworkBounds[mist.dataset.app];
    mist.style.setProperty('--mist-x', `${art.left - stage.left + art.width / 2}px`);
    mist.style.setProperty('--mist-y', `${art.top - stage.top + art.height / 2}px`);
    mist.style.setProperty('--mist-size', `${art.width * (right - left)}px`);
  }
  for (const light of lights) {
    const art = artRects[light.dataset.app];
    const x = art.left + art.width / 2;
    const y = art.top + art.height * .78;
    const dx = (intro.left + intro.width / 2 - x) * .16;
    const dy = intro.top + art.width * .18 - y;
    light.style.setProperty('--light-x', `${x + dx / 2 - stage.left}px`);
    light.style.setProperty('--light-y', `${y + dy / 2 - stage.top}px`);
    light.style.setProperty('--light-width', `${art.width * 1.42}px`);
    light.style.setProperty('--light-height', `${Math.hypot(dx, dy) + art.width * .34}px`);
    light.style.setProperty('--light-angle', `${Math.atan2(-dx, dy)}rad`);
  }
}

const layout = new ResizeObserver(positionLighting);
layout.observe(collection);
layout.observe(caption);
layout.observe(world);
for (const anchor of Object.values(anchors)) layout.observe(anchor);
positionLighting();

function useImages() {
  world.dataset.scene = 'image';
}

async function loadScene() {
  try {
    const { createCollectionScene } = await import('./scene.js');
    const ready = await createCollectionScene({
      canvas,
      anchors,
      showModels: false,
      artworkBounds,
      reducedMotion: motion.matches,
      onUnavailable: useImages,
    });
    if (disposed) {
      ready.dispose();
      return;
    }
    scene = ready;
    scene.setReducedMotion(motion.matches);
    updatePreview();
    world.dataset.scene = 'live';
  } catch (error) {
    useImages();
    console.info('Using the image background for the app collection.', error.message);
  }
}

function updateMotion() {
  if (motion.matches && setPointer(null)) updateScene();
  scene?.setReducedMotion(motion.matches);
}

motion.addEventListener('change', updateMotion);
window.addEventListener('scroll', positionLighting, { passive: true });
document.fonts.ready.then(() => {
  if (!disposed) positionLighting();
});
window.addEventListener('pagehide', event => {
  if (event.persisted) return;
  disposed = true;
  layout.disconnect();
  motion.removeEventListener('change', updateMotion);
  window.removeEventListener('scroll', positionLighting);
  scene?.dispose();
});

loadScene();
