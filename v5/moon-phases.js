import { mountLunarDisc } from './lunar-disc.js';
import { mountStoryScroll } from './story-scroll.js';

const phases = [
  'New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous',
  'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent',
];

// One lunation from AURA's Chennai calendar. Columns are Moon minus Sun
// longitude at local midnight (first row starts at conjunction), civil date,
// tithi at sunrise, sunrise and sunset in IST. A tithi can span two sunrises
// or fall between them. Neither the dates nor the names advance uniformly.
const calendar = [
  [0.000, '2026-11-09', 'Amavasya', '06:05', '17:40'],
  [5.425, '2026-11-10', 'Shukla Pratipada', '06:05', '17:40'],
  [16.653, '2026-11-11', 'Shukla Dvitiya', '06:06', '17:40'],
  [27.718, '2026-11-12', 'Shukla Tritiya', '06:06', '17:40'],
  [38.647, '2026-11-13', 'Shukla Chaturthi', '06:07', '17:40'],
  [49.477, '2026-11-14', 'Shukla Panchami', '06:07', '17:40'],
  [60.266, '2026-11-15', 'Shukla Shashthi', '06:07', '17:39'],
  [71.082, '2026-11-16', 'Shukla Saptami', '06:08', '17:39'],
  [82.008, '2026-11-17', 'Shukla Ashtami', '06:08', '17:39'],
  [93.132, '2026-11-18', 'Shukla Navami', '06:09', '17:39'],
  [104.548, '2026-11-19', 'Shukla Navami', '06:09', '17:39'],
  [116.342, '2026-11-20', 'Shukla Dashami', '06:10', '17:39'],
  [128.584, '2026-11-21', 'Shukla Ekadashi', '06:10', '17:39'],
  [141.313, '2026-11-22', 'Shukla Trayodashi', '06:11', '17:39'],
  [154.526, '2026-11-23', 'Shukla Chaturdashi', '06:11', '17:39'],
  [168.164, '2026-11-24', 'Purnima', '06:12', '17:39'],
  [182.110, '2026-11-25', 'Krishna Pratipada', '06:12', '17:40'],
  [196.208, '2026-11-26', 'Krishna Dvitiya', '06:13', '17:40'],
  [210.285, '2026-11-27', 'Krishna Tritiya', '06:13', '17:40'],
  [224.184, '2026-11-28', 'Krishna Chaturthi', '06:14', '17:40'],
  [237.788, '2026-11-29', 'Krishna Shashthi', '06:14', '17:40'],
  [251.031, '2026-11-30', 'Krishna Saptami', '06:15', '17:40'],
  [263.892, '2026-12-01', 'Krishna Ashtami', '06:15', '17:40'],
  [276.391, '2026-12-02', 'Krishna Navami', '06:16', '17:41'],
  [288.564, '2026-12-03', 'Krishna Dashami', '06:16', '17:41'],
  [300.458, '2026-12-04', 'Krishna Ekadashi', '06:17', '17:41'],
  [312.118, '2026-12-05', 'Krishna Dwadashi', '06:17', '17:41'],
  [323.585, '2026-12-06', 'Krishna Trayodashi', '06:18', '17:42'],
  [334.889, '2026-12-07', 'Krishna Chaturdashi', '06:18', '17:42'],
  [346.051, '2026-12-08', 'Amavasya', '06:19', '17:42'],
  [357.091, '2026-12-09', 'Amavasya', '06:20', '17:43'],
];

function dayAt(progress) {
  const angle = progress * 360;
  return calendar.findIndex((_, i) => !calendar[i + 1] || calendar[i + 1][0] > angle);
}

function sunIcon(rising) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M2 18h20M6 21h12M6 18a6 6 0 0 1 12 0M2 14h1.5M20.5 14H22M4 8.5l1.5 1.6M18.5 10.1 20 8.5"/>
    <path d="M12 2v7m-3 -4 3 -3 3 3" ${rising ? '' : 'transform="translate(0 11) scale(1 -1)"'}/>
  </svg>`;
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
        <p class="study-kicker">AURA’s Tamil calendar</p>
        <h2 id="study-material-title">A month by <em>moonlight.</em></h2>
        <p class="study-prose">A lunar day, or <i>tithi</i>, can span two sunrises.
          <span class="lunar-compare">Compare
            <button type="button" data-date="2026-11-18" aria-controls="lunar-calendar">18 Nov</button> and
            <button type="button" data-date="2026-11-19" aria-controls="lunar-calendar">19 Nov</button>.
          </span>
        </p>
        <div class="lunar-calendar">
          <div id="lunar-calendar">
            <div class="lunar-date">Chennai <span>·</span> <time></time></div>
            <p class="lunar-tithi"><span class="study-assist">Tithi at sunrise, </span><strong></strong></p>
            <div class="lunar-sun">
              <span>${sunIcon(true)} Sunrise <time></time></span>
              <span>${sunIcon(false)} Sunset <time></time></span>
              <small>IST</small>
            </div>
          </div>
          <div class="lunar-days">
            <button type="button" aria-label="Previous day" aria-controls="lunar-calendar">←</button>
            <button type="button" aria-label="Next day" aria-controls="lunar-calendar">→</button>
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
        <div class="lunar-keys"><i class="lunar-progress" aria-hidden="true"></i>${choices}</div>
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
  const progressLine = picker.querySelector('.lunar-progress');
  const choices = [...picker.querySelectorAll('input')];
  const phaseMenu = section.querySelector('.lunar-phase-menu select');
  const legend = picker.querySelector('legend');
  const [date, rise, set] = section.querySelectorAll('.lunar-calendar time');
  const tithi = section.querySelector('.lunar-tithi strong');
  const [back, forward] = section.querySelectorAll('.lunar-days button');
  const comparisons = section.querySelectorAll('.lunar-compare button');
  const status = section.querySelector('[role="status"]');
  const dateFormat = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
  });
  let currentDay = -1;
  let lastPhase = -1;
  let lastLight = -1;

  function draw(progress) {
    disc.draw(progress);
    hand.style.transform = 'rotate(' + progress + 'turn)';
    progressLine.style.transform = 'scaleX(' + progress + ')';
    const lit = Math.round(50 * (1 - Math.cos(progress * 2 * Math.PI)));
    const waxing = progress < .5;
    let phase;
    if (lit === 0) phase = 0;
    else if (lit === 100) phase = 4;
    else if (lit === 50) phase = waxing ? 2 : 6;
    else if (lit < 50) phase = waxing ? 1 : 7;
    else phase = waxing ? 3 : 5;
    if (phase !== lastPhase) {
      name.textContent = phases[phase];
      choices[phase].checked = true;
      phaseMenu.value = phase;
      lastPhase = phase;
    }
    if (lit !== lastLight) {
      reading.textContent = String(lit);
      lastLight = lit;
    }
    const day = dayAt(progress);
    if (day !== currentDay) {
      const [, iso, lunarDay, sunrise, sunset] = calendar[day];
      date.dateTime = iso;
      date.textContent = dateFormat.format(new Date(iso));
      tithi.textContent = lunarDay;
      rise.textContent = sunrise;
      set.textContent = sunset;
      back.setAttribute('aria-disabled', String(day === 0));
      forward.setAttribute('aria-disabled', String(day === calendar.length - 1));
      for (const button of comparisons) {
        button.setAttribute('aria-pressed', String(button.dataset.date === iso));
      }
      currentDay = day;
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
  function choose(progress, duration = 0) {
    if (!navigation.seek(progress, duration)) draw(progress);
    // Announce the chosen reading once, without speaking every scroll frame.
    const [, iso, lunarDay, sunrise, sunset] = calendar[dayAt(progress)];
    status.textContent = `${dateFormat.format(new Date(iso))}. ${lunarDay} at sunrise, ${sunrise}. Sunset ${sunset} IST.`;
  }
  function chooseDay(day) {
    if (!calendar[day]) return;
    const start = calendar[day][0];
    const end = calendar[day + 1]?.[0] ?? 360;
    // Land on the exact phase if this day contains a stop on the dial.
    const stop = Math.ceil(start / 45) * 45;
    choose((stop <= end ? stop : (start + end) / 2) / 360);
  }
  back.addEventListener('click', () => chooseDay(currentDay - 1));
  forward.addEventListener('click', () => chooseDay(currentDay + 1));
  for (const button of comparisons) {
    const day = calendar.findIndex(([, iso]) => iso === button.dataset.date);
    button.addEventListener('click', () => chooseDay(day));
  }
  // Click also fires for keyboard activation and for an already-selected phase.
  picker.addEventListener('click', event => {
    if (!event.target.matches('input')) return;
    choose(Number(event.target.value) / 8, event.detail > 0 ? .25 : 0);
  });
  phaseMenu.addEventListener('change', () => {
    choose(Number(phaseMenu.value) / 8);
  });
  return {
    ...navigation,
    destroy() {
      navigation.destroy();
      disc.destroy();
    },
  };
}
