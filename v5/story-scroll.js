const scripts = new Map();

function loadScript(file) {
  if (scripts.has(file)) return scripts.get(file);
  const loading = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    // Fetch the motion scripts together, but execute GSAP before its plugin.
    script.async = false;
    script.src = new URL('./vendor/' + file, import.meta.url);
    script.onload = resolve;
    script.onerror = () => {
      scripts.delete(file);
      script.remove();
      reject(new Error('Could not load ' + file));
    };
    document.head.append(script);
  });
  scripts.set(file, loading);
  return loading;
}

async function loadMotion() {
  const nativeTouch = matchMedia('(pointer: coarse)').matches;
  await Promise.all([
    loadScript('gsap.min.js'),
    loadScript('ScrollTrigger.min.js'),
    !nativeTouch && loadScript('lenis.min.js'),
  ]);
  return nativeTouch ? null : window.Lenis;
}

// Only the active chapter owns a scroll controller and pin.
export function mountStoryScroll(section, options) {
  const preference = matchMedia('(prefers-reduced-motion: no-preference)');
  const skip = section.querySelector('[data-story-skip]');
  const following = section.nextElementSibling;
  let navigation;
  let generation = 0;
  let progress = 0;
  let manual = false;

  // A tall book can require another swipe to reach its answer. Keep the
  // reader's slider choice until the whole scene has left the viewport.
  const visibility = options.scrollWhenOversized && 'IntersectionObserver' in window
    ? new IntersectionObserver(([entry]) => {
      if (!manual || entry.isIntersecting || !section.classList.contains('story-flow')) return;
      manual = false;
      draw(entry.boundingClientRect.top < 0 ? 1 : 0);
    })
    : null;
  visibility?.observe(section);

  function draw(value) {
    if (value === progress) return;
    progress = value;
    options.draw(value);
  }

  function scrub(value) {
    if (manual && section.classList.contains('story-flow')) return;
    manual = false;
    draw(value);
  }

  // Removing the pin collapses its scroll distance. Anchor the visible content
  // before changing layout so a system preference change keeps the reader's place.
  function readingPosition() {
    const top = section.getBoundingClientRect().top;
    const header = document.querySelector('.masthead').offsetHeight;
    const nextTop = following?.getBoundingClientRect().top;
    // Only anchor the overview after the scene has moved past the header.
    // At 100% a restored scene may still be waiting for its pin to expand.
    if (nextTop < innerHeight - 2 && top < header - 2) {
      return { element: following, top: nextTop };
    }
    if (top > header + 2) return null;
    return { element: section, top, progress };
  }

  async function configureMotion() {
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
    let WheelScroller;
    try {
      WheelScroller = await loadMotion();
    } catch {
      // The chapter's buttons work independently of the scroll libraries.
      return;
    }
    if (current === generation) {
      navigation = createPin(section, { ...options, draw: scrub, WheelScroller, readingPosition });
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
    refreshPin: value => navigation?.refreshPin(value),
    capture() {
      const place = readingPosition();
      return {
        scrollY: window.scrollY, progress, manual,
        top: place?.top, after: place?.element === following,
      };
    },
    restore(saved) {
      manual = saved.manual;
      draw(saved.progress);
      if (saved.top == null) window.scrollTo({ top: saved.scrollY, behavior: 'instant' });
      else restoreAnchor({ element: saved.after ? following : section, top: saved.top });
    },
    seek(value, duration) {
      if (navigation?.seek(value, duration)) return true;
      progress = value;
      manual = Boolean(options.scrollWhenOversized);
      return false;
    },
    destroy() {
      ++generation;
      visibility?.disconnect();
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

function createPin(section, { id, draw, distance, pinClass = 'story-scroll', onPinChange, shouldPin = () => true, scrollWhenOversized = false, WheelScroller, readingPosition }) {
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  const masthead = document.querySelector('.masthead');
  const cover = document.querySelector('.story-cover');
  const dialogs = Array.from(document.querySelectorAll('dialog'));
  const dialogOpen = () => dialogs.some(dialog => dialog.open);
  let pin;
  let lenis;
  let resizeTimer;
  let resizePosition;
  let layoutFrame;
  let wheelFrame = 0;
  let layoutWidth, layoutHeight, headerHeight;
  let focusBeforeRefresh;
  let fragmentBeforeRefresh;
  let disposed = false;

  const syncDialogs = () => { if (dialogOpen()) lenis?.stop(); else lenis?.start(); };

  // Native touch scrolling drives ScrollTrigger directly. A wheel tween only
  // needs animation frames from its first input through its last moving frame.
  function tick(now) {
    lenis.raf(now);
    wheelFrame = lenis.isScrolling === 'smooth' ? requestAnimationFrame(tick) : 0;
  }
  function startWheelFrames() {
    if (wheelFrame) return;
    lenis.raf(performance.now());
    wheelFrame = requestAnimationFrame(tick);
  }
  function scrollToPosition(top, duration = 0, onComplete) {
    if (!lenis) {
      window.scrollTo({ top, behavior: duration ? 'smooth' : 'instant' });
    } else if (duration) {
      startWheelFrames();
      lenis.scrollTo(top, { duration, onComplete });
    } else {
      lenis.scrollTo(top, { immediate: true });
    }
  }

  // ScrollTrigger reparents the scene when it adds or removes the spacer.
  function restoreFocus(control) {
    if (section.contains(control) && document.activeElement === document.body) {
      control.focus({ preventScroll: true });
    }
  }
  // A deep link can already be at the footer when a pin spacer is inserted
  // or refreshed. Only anchor it if the reader can currently see it.
  function visibleFragment() {
    // History can restore the hash before the router mounts its new target;
    // WebKit then leaves :target empty even when the footer has focus.
    const target = document.getElementById(location.hash.slice(1));
    if (!target || !(section.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING) ||
        section.contains(target)) return null;
    const rect = target.getBoundingClientRect();
    return rect.top < innerHeight && rect.bottom > masthead.offsetHeight
      ? { element: target, top: rect.top } : null;
  }
  function rememberFocus() {
    focusBeforeRefresh = document.activeElement;
    fragmentBeforeRefresh = visibleFragment();
  }
  function finishRefresh() {
    restoreFocus(focusBeforeRefresh);
    focusBeforeRefresh = null;
    if (fragmentBeforeRefresh) restoreAnchor(fragmentBeforeRefresh);
    fragmentBeforeRefresh = null;
  }

  function clearPin() {
    const control = document.activeElement;
    pin?.kill();
    restoreFocus(control);
    pin = null;
    cancelAnimationFrame(wheelFrame);
    wheelFrame = 0;
    lenis?.destroy();
    lenis = null;
    section.classList.remove(pinClass, 'story-flow');
    onPinChange?.(false);
  }

  function position() {
    return pin && {
      progress: pin.progress,
      active: pin.isActive || Math.abs(window.scrollY - pin.start) < 2,
      after: window.scrollY > pin.end ? window.scrollY - pin.end : null,
    };
  }

  function configure() {
    if (disposed) return;
    cancelAnimationFrame(layoutFrame);
    const previous = resizePosition ?? position();
    resizePosition = null;
    // A visitor can already be reading the footer when the libraries and
    // fonts finish loading. Measure before the pin's CSS changes its position.
    const place = previous ? null : visibleFragment() ?? readingPosition();
    clearPin();
    layoutWidth = document.documentElement.clientWidth;
    layoutHeight = cover.offsetHeight;
    headerHeight = masthead.offsetHeight;
    section.style.setProperty('--story-header', headerHeight + 'px');
    section.classList.add(pinClass);
    onPinChange?.(true);
    // Allow size-container units to settle before checking whether the scene fits.
    layoutFrame = requestAnimationFrame(() => {
      layoutFrame = requestAnimationFrame(() => finishLayout(previous, place));
    });
  }

  function finishLayout(previous, place) {
    const fits = section.offsetHeight <= window.innerHeight - masthead.offsetHeight + 2;
    if (!fits) {
      clearPin();
      if (!scrollWhenOversized) {
        if (place) restoreAnchor(place);
        return;
      }
      section.classList.add('story-flow');
    }

    if (WheelScroller) {
      lenis = new WheelScroller({ lerp: .14, prevent: dialogOpen });
      lenis.on('scroll', ScrollTrigger.update);
      lenis.on('virtual-scroll', ({ event }) => {
        if (event.type === 'wheel' && !event.ctrlKey && !dialogOpen()) startWheelFrames();
      });
    }
    const pinned = fits && shouldPin();
    bindTrigger(pinned);
    if (place?.element === section && pinned) seek(place.progress);
    else if (place) {
      restoreAnchor(place);
      ScrollTrigger.update();
    } else if (previous?.active) seek(previous.progress);
    else if (previous && previous.after !== null) {
      scrollToPosition(pin.end + previous.after);
    }
    // A flowing scene can show a manually chosen step at any scroll position.
    draw(!pinned && place?.element === section ? place.progress : pin.progress);
    syncDialogs();
  }

  function bindTrigger(pinned) {
    const control = document.activeElement;
    pin?.kill();
    pin = ScrollTrigger.create({
      id,
      trigger: section,
      start: () => 'top ' + masthead.offsetHeight + 'px',
      end: () => pinned ? '+=' + Math.max(1000, Math.round(window.innerHeight * distance)) : 'clamp(bottom 85%)',
      pin: pinned,
      onUpdate: self => { if (!resizePosition) draw(self.progress); },
    });
    pin.refresh();
    restoreFocus(control);
    lenis?.resize();
  }

  function seek(progress, duration = 0) {
    if (!pin) return false;
    const destination = Math.round(pin.start + progress * (pin.end - pin.start));
    // Lenis treats a seek to the current pixel as a no-op, even mid-flight.
    if (lenis?.isScrolling === 'smooth' && destination === lenis.targetScroll) {
      lenis.stop();
      lenis.start();
    }
    if (duration) {
      scrollToPosition(destination, duration, () => draw(progress));
      return true;
    }
    scrollToPosition(destination);
    ScrollTrigger.update();
    draw(progress);
    return true;
  }

  // Tab can centre the first control before the next scroll event, scrubbing
  // past the opening step. Put the whole scene below the header on entry.
  function alignKeyboardEntry(event) {
    if (!pin?.pin || pin.progress > 0 || !event.relatedTarget || section.contains(event.relatedTarget)) return;
    if (event.target.tabIndex >= 0 && event.target.matches(':focus-visible')) seek(0);
  }

  function resize() {
    // The cover uses 100svh. Browser chrome and pinch zoom can resize the
    // visible viewport without changing the space used to lay out the story.
    if (document.documentElement.clientWidth === layoutWidth && cover.offsetHeight === layoutHeight &&
        masthead.offsetHeight === headerHeight) return;
    // Scroll anchoring can change scrollY on resize before the pin is measured.
    resizePosition ??= position();
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(configure, 120);
  }
  document.fonts.ready.then(configure);
  ScrollTrigger.addEventListener('refreshInit', rememberFocus);
  ScrollTrigger.addEventListener('refresh', finishRefresh);
  section.addEventListener('focusin', alignKeyboardEntry);
  window.addEventListener('resize', resize);
  for (const dialog of dialogs) dialog.addEventListener('toggle', syncDialogs);
  return {
    // A static result needs the same layout, without the trace's scroll distance.
    refreshPin(progress) {
      if (!pin || !section.classList.contains(pinClass)) return;
      const pinned = shouldPin();
      if (Boolean(pin.pin) === pinned) return;
      const top = section.getBoundingClientRect().top;
      bindTrigger(pinned);
      if (pinned) seek(progress);
      else scrollToPosition(window.scrollY + section.getBoundingClientRect().top - top);
    },
    // In a flowing scene, keep a reader's hand on the slider as they drag it.
    seek: (progress, duration) => Boolean(pin?.pin) && seek(progress, duration),
    enter(immediate = false) {
      if (!pin) return false;
      scrollToPosition(pin.start, immediate ? 0 : .5);
      return true;
    },
    skipToLinks(target) {
      if (!pin) return false;
      lenis?.resize();
      const top = window.scrollY + target.getBoundingClientRect().top - masthead.offsetHeight;
      scrollToPosition(top);
      return true;
    },
    destroy() {
      disposed = true;
      clearTimeout(resizeTimer);
      cancelAnimationFrame(layoutFrame);
      ScrollTrigger.removeEventListener('refreshInit', rememberFocus);
      ScrollTrigger.removeEventListener('refresh', finishRefresh);
      section.removeEventListener('focusin', alignKeyboardEntry);
      window.removeEventListener('resize', resize);
      for (const dialog of dialogs) dialog.removeEventListener('toggle', syncDialogs);
      clearPin();
      section.style.removeProperty('--story-header');
    },
  };
}
