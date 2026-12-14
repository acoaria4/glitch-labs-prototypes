import { mountLunarDisc } from './lunar-disc.js';
import { mountStoryScroll } from './story-scroll.js';

const phases = [
  'New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous',
  'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent',
];

// One turn represents the Moon gaining 360° on the Sun. Each 12° interval
// is one tithi. The two halves share their first fourteen names.
const tithis = [
  'Pratipada', 'Dvitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami',
  'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi',
];
const lunarDays = [
  'Amavasya',
  ...tithis.map(name => 'Shukla ' + name), 'Purnima',
  ...tithis.map(name => 'Krishna ' + name), 'Amavasya',
];
const days = lunarDays.length - 1;

function lunarReading(progress) {
  // Give each principal phase a small landing area for touch and scroll
  // rounding. In particular, full moon should always display Purnima.
  const quarter = Math.round(progress * 4) / 4;
  const position = Math.abs(progress - quarter) < .004 ? quarter : progress;
  const day = Math.ceil(position * days);
  // Even indices are the four principal phases. Odd indices lie between them.
  const phase = position === quarter ? (quarter * 8) % 8 : Math.floor(position * 4) * 2 + 1;
  const illumination = Math.round(50 * (1 - Math.cos(position * 2 * Math.PI)));
  let light = String(illumination);
  if (illumination === 0 && phase !== 0) light = '<1';
  if (illumination === 100 && phase !== 4) light = '>99';
  return { day, phase, light };
}

function dayLabel(day, phase) {
  if (day === 0) return 'Start of the cycle';
  if (phase === 0 || phase === 4) return `Lunar day ${day} of ${days}`;
  return `Lunar day ${day} · ${phase < 4 ? 'Waxing' : 'Waning'}`;
}

// The day controls stop at the middle of a tithi, except for the two
// culminating phases. The opening new moon also closes the preceding cycle.
function dayPosition(day) {
  return day % 15 === 0 ? day / days : (day - .5) / days;
}

function atlasPosition(index) {
  return (index % 4) * 100 / 3 + '% ' + Math.floor(index / 4) * 100 + '%';
}

export function moonPhases() {
  const section = document.createElement('section');
  section.className = 'study-material lunar-study';
  section.setAttribute('aria-labelledby', 'study-material-title');
  const choices = phases.map((phase, index) => `
    <label class="lunar-choice">
      <input type="radio" name="aura-lunar-phase" value="${index}" ${index === 0 ? 'checked' : ''}>
      <span class="lunar-key">
        <i class="lunar-mini" aria-hidden="true" style="background-position:${atlasPosition(index)}"></i>
        <span>${phase}</span>
      </span>
    </label>`).join('');
  section.innerHTML = `
    <div class="lunar-atlas">
      <div class="lunar-copy">
        <p class="study-kicker">AURA’s lunar calendar</p>
        <h2 id="study-material-title">A month by <em>moonlight.</em></h2>
        <p class="study-prose">From the first sliver of light to the fullness of the Moon, and back again.</p>
        <div class="lunar-calendar">
          <div class="lunar-scale" aria-hidden="true">
            ${'<i></i>'.repeat(days + 1)}<span></span>
          </div>
          <div id="lunar-calendar">
            <p class="lunar-day"></p>
            <p class="lunar-tithi"><strong></strong></p>
          </div>
          <div class="lunar-days">
            <button type="button" aria-label="Previous lunar day" aria-controls="lunar-calendar">←</button>
            <button type="button" aria-label="Next lunar day" aria-controls="lunar-calendar">→</button>
          </div>
          <span class="study-assist" role="status"></span>
        </div>
      </div>
      <figure class="lunar-figure">
        <div class="lunar-sky" aria-hidden="true">
          <div class="lunar-sight">
            <span class="lunar-north">N</span><i class="lunar-disc"></i><span class="lunar-hand"></span>
          </div>
        </div>
        <figcaption class="lunar-readout">
          <strong>New moon</strong>
          <label class="lunar-phase-menu"><small>Choose a phase</small>
            <select aria-describedby="lunar-calendar">${phases.map((phase, index) => `<option value="${index}">${phase}</option>`).join('')}</select>
          </label>
          <span><b class="lunar-percentage">0</b>% illuminated</span>
        </figcaption>
      </figure>
      <fieldset class="lunar-picker" aria-describedby="lunar-calendar">
        <legend>Choose a phase</legend>
        <div class="lunar-keys">${choices}</div>
      </fieldset>
      <div class="lunar-foot">
        <a class="lunar-credit" href="https://svs.gsfc.nasa.gov/4720/">Lunar maps · NASA SVS <span aria-hidden="true">↗</span></a>
        <a class="lunar-skip" data-story-skip href="#story-links">Skip to app links <span aria-hidden="true">↓</span></a>
      </div>
    </div>`;
  return section;
}

export function mountMoonPhases(section) {
  const disc = mountLunarDisc(section.querySelector('.lunar-disc'));
  const hand = section.querySelector('.lunar-hand');
  const name = section.querySelector('.lunar-readout strong');
  const reading = section.querySelector('.lunar-percentage');
  const picker = section.querySelector('.lunar-picker');
  const choices = [...picker.querySelectorAll('input')];
  const phaseMenu = section.querySelector('.lunar-phase-menu select');
  const legend = picker.querySelector('legend');
  const dayReadout = section.querySelector('.lunar-day');
  const tithi = section.querySelector('.lunar-tithi strong');
  const pointer = section.querySelector('.lunar-scale span');
  const [back, forward] = section.querySelectorAll('.lunar-days button');
  const status = section.querySelector('[role="status"]');
  let currentDay = -1;
  let lastPhase = -1;
  let lastLight = '';

  function draw(progress) {
    disc.draw(progress);
    hand.style.transform = 'rotate(' + progress + 'turn)';
    pointer.style.transform = 'translateX(' + progress * 100 + '%)';
    const { day, phase, light } = lunarReading(progress);
    if (day !== currentDay || phase !== lastPhase) {
      dayReadout.textContent = dayLabel(day, phase);
      tithi.textContent = lunarDays[day];
      back.setAttribute('aria-disabled', String(day === 0));
      forward.setAttribute('aria-disabled', String(day === days));
      currentDay = day;
    }
    if (phase !== lastPhase) {
      name.textContent = phases[phase];
      choices[phase].checked = true;
      phaseMenu.value = phase;
      lastPhase = phase;
    }
    if (light !== lastLight) {
      reading.textContent = light;
      lastLight = light;
    }
  }

  draw(0);
  const navigation = mountStoryScroll(section, {
    id: 'aura-lunar-cycle',
    draw,
    distance: 2.2,
    pinClass: 'lunar-scroll',
    onPinChange: pinned => { legend.textContent = pinned ? 'Scroll or choose a phase' : 'Choose a phase'; },
  });

  // The pin handles keyboard entry itself. Without it, Tab can centre a day
  // button and leave the Moon behind the masthead. Frame the atlas once.
  function frameKeyboardFocus({ target, relatedTarget }) {
    // Restoring history can return focus from the collection at a saved scroll position.
    if (section.classList.contains('lunar-scroll') || target.tabIndex < 0 ||
        !relatedTarget?.closest('.story-view')) return;
    const changingPhase = picker.contains(target) && picker.contains(relatedTarget);
    if (!changingPhase && !target.matches(':focus-visible')) return;
    const header = document.querySelector('.masthead').offsetHeight;
    const available = innerHeight - header;
    if (!section.contains(relatedTarget) || relatedTarget.tabIndex < 0) {
      const atlas = section.querySelector('.lunar-atlas').getBoundingClientRect();
      // A short laptop may fit the instrument and phase strip without the links.
      const bottom = atlas.height > available && picker.offsetHeight && !target.matches('a')
        ? picker.getBoundingClientRect().bottom : atlas.bottom;
      const spare = available - (bottom - atlas.top);
      if (spare >= 0 && (atlas.top < header || bottom > innerHeight)) {
        window.scrollBy({ top: atlas.top - header - spare / 2, behavior: 'instant' });
        return;
      }
    }
    // The radio itself is just one pixel. Keep the visible label and its
    // outline in view on short screens, moving only as far as necessary.
    const control = target.closest('.lunar-choice') ?? target;
    const { top, bottom } = control.getBoundingClientRect();
    const shift = top < header + 8 ? top - header - 8 : Math.max(0, bottom + 8 - innerHeight);
    if (shift) window.scrollBy({ top: shift, behavior: 'instant' });
  }
  section.addEventListener('focusin', frameKeyboardFocus);

  function choose(progress, duration = 0) {
    if (!navigation.seek(progress, duration)) draw(progress);
    // Announce the chosen reading once, without speaking every scroll frame.
    const { day, phase, light } = lunarReading(progress);
    const ordinal = day ? `Lunar day ${day}. ` : '';
    status.textContent = `${ordinal}${lunarDays[day]}. ${phases[phase]}, ${light}% illuminated.`;
  }
  back.addEventListener('click', () => {
    if (currentDay > 0) choose(dayPosition(currentDay - 1));
  });
  forward.addEventListener('click', () => {
    if (currentDay < days) choose(dayPosition(currentDay + 1));
  });
  // Click also fires for keyboard activation and for an already-selected phase.
  picker.addEventListener('click', event => {
    if (!event.target.matches('input')) return;
    // WebKit drops :focus-visible as the arrow keys move between radios.
    picker.toggleAttribute('data-keyboard', event.detail === 0);
    const destination = Number(event.target.value) / phases.length;
    // A click checks the target radio before the animated seek even starts.
    // Let draw() advance the selection alongside the Moon during the journey.
    if (event.detail > 0) choices[lastPhase].checked = true;
    choose(destination, event.detail > 0 ? .25 : 0);
  });
  phaseMenu.addEventListener('change', () => {
    choose(Number(phaseMenu.value) / phases.length);
  });
  return {
    ...navigation,
    destroy() {
      section.removeEventListener('focusin', frameKeyboardFocus);
      navigation.destroy();
      disc.destroy();
    },
  };
}
