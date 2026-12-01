let libraries;

function loadScript(file) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL('./vendor/' + file, import.meta.url);
    script.onload = resolve;
    script.onerror = () => { script.remove(); reject(new Error('Could not load ' + file)); };
    document.head.append(script);
  });
}

function loadMotion() {
  if (!libraries) {
    libraries = Promise.all([
      loadScript('gsap.min.js').then(() => loadScript('ScrollTrigger.min.js')),
      loadScript('lenis.min.js'),
    ]).catch(error => { libraries = null; throw error; });
  }
  return libraries;
}

// Only the active chapter owns a smooth scroller, ticker callback and pin.
export function mountStoryScroll(section, options) {
  const preference = matchMedia('(prefers-reduced-motion: no-preference)');
  const skip = section.querySelector('[data-story-skip]');
  const following = section.nextElementSibling;
  let navigation;
  let generation = 0;
  let progress = 0;

  function draw(value) {
    progress = value;
    options.draw(value);
  }

  // Removing the pin collapses its scroll distance. Anchor the visible content
  // before changing layout so a system preference change keeps the reader's place.
  function readingPosition() {
    const top = section.getBoundingClientRect().top;
    const header = document.querySelector('.masthead').offsetHeight;
    if (top > header + 2) return null;
    const nextTop = following?.getBoundingClientRect().top;
    if (nextTop < (innerHeight + header) / 2) {
      return { element: following, top: nextTop };
    }
    return { element: section, top, progress };
  }

  async function configureMotion(event) {
    const current = ++generation;
    if (!preference.matches) {
      const place = navigation && readingPosition();
      navigation?.destroy();
      navigation = null;
      if (place) {
        restoreAnchor(place);
        if (place.element === section) draw(place.progress);
      }
      return;
    }
    try {
      await loadMotion();
    } catch {
      // The chapter's buttons work independently of the scroll libraries.
      return;
    }
    if (current === generation) {
      navigation = createPin(section, { ...options, draw }, event && readingPosition());
    }
  }

  function skipAhead(event) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById('story-links');
    if (!target) return;
    event.preventDefault();
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    if (!navigation?.skipToLinks(target)) target.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  skip?.addEventListener('click', skipAhead);
  preference.addEventListener('change', configureMotion);
  configureMotion();
  return {
    enter: immediate => Boolean(navigation?.enter(immediate)),
    seek(value, duration) {
      if (navigation?.seek(value, duration)) return true;
      progress = value;
      return false;
    },
    destroy() {
      ++generation;
      preference.removeEventListener('change', configureMotion);
      skip?.removeEventListener('click', skipAhead);
      navigation?.destroy();
    },
  };
}

function restoreAnchor(place) {
  const delta = place.element.getBoundingClientRect().top - place.top;
  if (Math.abs(delta) > .5) window.scrollBy({ top: delta, behavior: 'instant' });
}

function createPin(section, { id, draw, distance, pinClass = 'story-scroll', onPinChange, scrollWhenOversized = false }, initialPlace) {
  const { gsap, ScrollTrigger, Lenis } = window;
  gsap.registerPlugin(ScrollTrigger);
  const masthead = document.querySelector('.masthead');
  const menu = document.querySelector('.index-sheet');
  let pin;
  let lenis;
  let resizeTimer;
  let resizePosition;
  let layoutFrame;
  let focusBeforeRefresh;
  let disposed = false;

  const tick = seconds => lenis.raf(seconds * 1000);
  const syncMenu = () => { if (menu.open) lenis?.stop(); else lenis?.start(); };

  // ScrollTrigger reparents the scene when it adds or removes the spacer.
  function restoreFocus(control) {
    if (section.contains(control) && document.activeElement === document.body) {
      control.focus({ preventScroll: true });
    }
  }
  function rememberFocus() { focusBeforeRefresh = document.activeElement; }
  function finishRefresh() {
    restoreFocus(focusBeforeRefresh);
    focusBeforeRefresh = null;
  }

  function clearPin() {
    const control = document.activeElement;
    pin?.kill();
    restoreFocus(control);
    pin = null;
    gsap.ticker.remove(tick);
    lenis?.destroy();
    lenis = null;
    section.classList.remove(pinClass, 'story-flow');
    onPinChange?.(false);
  }

  function position() {
    return pin && {
      progress: pin.progress,
      active: pin.isActive,
      after: window.scrollY > pin.end ? window.scrollY - pin.end : null,
    };
  }

  function configure() {
    if (disposed) return;
    cancelAnimationFrame(layoutFrame);
    const previous = resizePosition ?? position();
    resizePosition = null;
    clearPin();
    const header = masthead.offsetHeight;
    section.style.setProperty('--story-header', header + 'px');
    section.classList.add(pinClass);
    onPinChange?.(true);
    // Allow size-container units to settle before checking whether the scene fits.
    layoutFrame = requestAnimationFrame(() => {
      layoutFrame = requestAnimationFrame(() => finishLayout(previous));
    });
  }

  function finishLayout(previous) {
    const place = initialPlace;
    initialPlace = null;
    const fits = section.offsetHeight <= window.innerHeight - masthead.offsetHeight + 2;
    if (!fits) {
      clearPin();
      if (!scrollWhenOversized) {
        if (place) restoreAnchor(place);
        return;
      }
      section.classList.add('story-flow');
    }

    lenis = new Lenis({ lerp: .14, prevent: () => menu.open });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick);
    const control = document.activeElement;
    pin = ScrollTrigger.create({
      id,
      trigger: section,
      start: () => 'top ' + masthead.offsetHeight + 'px',
      end: () => fits ? '+=' + Math.max(1000, Math.round(window.innerHeight * distance)) : 'clamp(bottom 85%)',
      pin: fits,
      onUpdate: self => { if (!resizePosition) draw(self.progress); },
    });
    pin.refresh();
    restoreFocus(control);
    lenis.resize();
    if (place?.element === section && fits) seek(place.progress);
    else if (place) {
      restoreAnchor(place);
      ScrollTrigger.update();
    } else if (previous?.active) seek(previous.progress);
    else if (previous && previous.after !== null) {
      lenis.scrollTo(pin.end + previous.after, { immediate: true });
    }
    // A flowing scene can show a manually chosen step at any scroll position.
    draw(!fits && place?.element === section ? place.progress : pin.progress);
    syncMenu();
  }

  function seek(progress, duration = 0) {
    if (!pin) return false;
    const destination = Math.round(pin.start + progress * (pin.end - pin.start));
    // Lenis treats a seek to the current pixel as a no-op, even mid-flight.
    if (lenis.isScrolling === 'smooth' && destination === lenis.targetScroll) {
      lenis.stop();
      lenis.start();
    }
    if (duration) {
      lenis.scrollTo(destination, { duration, onComplete: () => draw(progress) });
      return true;
    }
    lenis.scrollTo(destination, { immediate: true });
    ScrollTrigger.update();
    draw(progress);
    return true;
  }
  function resize() {
    // Scroll anchoring can change scrollY on resize before the pin is measured.
    resizePosition ??= position();
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(configure, 120);
  }
  document.fonts.ready.then(configure);
  ScrollTrigger.addEventListener('refreshInit', rememberFocus);
  ScrollTrigger.addEventListener('refresh', finishRefresh);
  window.addEventListener('resize', resize);
  menu.addEventListener('toggle', syncMenu);
  return {
    // In a flowing scene, keep a reader's hand on the slider as they drag it.
    seek: (progress, duration) => Boolean(pin?.pin) && seek(progress, duration),
    enter(immediate = false) {
      if (!pin) return false;
      lenis.scrollTo(pin.start, immediate ? { immediate: true } : { duration: .5 });
      return true;
    },
    skipToLinks(target) {
      if (!pin) return false;
      lenis.resize();
      const top = window.scrollY + target.getBoundingClientRect().top - masthead.offsetHeight;
      lenis.scrollTo(top, { immediate: true });
      return true;
    },
    destroy() {
      disposed = true;
      clearTimeout(resizeTimer);
      cancelAnimationFrame(layoutFrame);
      ScrollTrigger.removeEventListener('refreshInit', rememberFocus);
      ScrollTrigger.removeEventListener('refresh', finishRefresh);
      window.removeEventListener('resize', resize);
      menu.removeEventListener('toggle', syncMenu);
      clearPin();
      section.style.removeProperty('--story-header');
    },
  };
}
