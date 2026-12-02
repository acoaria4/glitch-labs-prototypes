import { mountLunarDisc } from './lunar-disc.js';
import { mountStoryScroll } from './story-scroll.js';

const phases = [
  'New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous',
  'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent',
];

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
        <p class="study-kicker">The lunar cycle</p>
        <h2 id="study-material-title">A month by <em>moonlight.</em></h2>
        <p class="study-prose">The Sun lights half the Moon. As the Moon circles Earth, we see its sunlit face grow from a sliver to a full disc and back again.</p>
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
            <select>${phases.map((phase, index) => `<option value="${index}">${phase}</option>`).join('')}</select>
          </label>
          <span>0% illuminated</span>
        </figcaption>
      </figure>
      <fieldset class="lunar-picker">
        <legend>Choose a phase</legend>
        <div class="lunar-keys"><i class="lunar-progress" aria-hidden="true"></i>${choices}</div>
      </fieldset>
      <div class="lunar-foot">
        <a class="lunar-credit" href="https://svs.gsfc.nasa.gov/4720/" aria-label="Lunar surface maps by NASA’s Scientific Visualization Studio">Lunar maps · NASA SVS</a>
        <a class="lunar-skip" data-story-skip href="#story-links">Skip to app links <span aria-hidden="true">↓</span></a>
      </div>
    </div>`;
  return section;
}

export function mountMoonPhases(section) {
  const disc = mountLunarDisc(section.querySelector('.lunar-disc'));
  const hand = section.querySelector('.lunar-hand');
  const name = section.querySelector('.lunar-readout strong');
  const reading = section.querySelector('.lunar-readout > span');
  const picker = section.querySelector('.lunar-picker');
  const progressLine = picker.querySelector('.lunar-progress');
  const choices = [...picker.querySelectorAll('input')];
  const phaseMenu = section.querySelector('.lunar-phase-menu select');
  const legend = picker.querySelector('legend');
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
      reading.textContent = lit + '% illuminated';
      lastLight = lit;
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
  // Click also fires for keyboard activation and for an already-selected phase.
  picker.addEventListener('click', event => {
    if (!event.target.matches('input')) return;
    const progress = Number(event.target.value) / 8;
    if (!navigation.seek(progress, event.detail > 0 ? .25 : 0)) draw(progress);
  });
  phaseMenu.addEventListener('change', () => {
    const progress = Number(phaseMenu.value) / 8;
    if (!navigation.seek(progress)) draw(progress);
  });
  return {
    enter: navigation.enter,
    destroy() {
      navigation.destroy();
      disc.destroy();
    },
  };
}
