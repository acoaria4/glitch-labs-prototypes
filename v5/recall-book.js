import { mountStoryScroll } from './story-scroll.js';

// Adapted from Lumen's Grade 10 science item lumen-g10-science-10-014.
export function recallBook() {
  const section = document.createElement('section');
  section.className = 'study-material lumen-library';
  section.setAttribute('aria-labelledby', 'study-material-title');
  section.innerHTML = `
    <div class="lumen-book">
      <figure class="lumen-plate">
        <figcaption>Dispersion of light</figcaption>
        <div class="lumen-prism" role="img" aria-label="White light enters the left face of a triangular prism and spreads into a spectrum on the right.">
          <div class="lumen-prism-art" aria-hidden="true">
            <img class="lumen-cold-glass" src="${new URL('./assets/prism-unlit.webp', import.meta.url).href}" width="1200" height="960" loading="lazy" decoding="async" fetchpriority="low" alt="">
            <img class="lumen-lit-glass" src="${new URL('./assets/prism-plate.webp', import.meta.url).href}" width="1200" height="960" loading="lazy" decoding="async" fetchpriority="low" alt="">
            <i class="lumen-wavefront"></i>
            <svg class="lumen-red-path" viewBox="0 0 1200 960">
              <path d="M413 449 L742 470 L1200 566" pathLength="1" fill="none" stroke="#ff8474" stroke-width="5"/>
            </svg>
            <span class="lumen-red-ray"><span>Red</span></span>
          </div>
        </div>
        <div class="lumen-plate-key">
          <label for="lumen-light-trace"><span class="lumen-scroll-hint">Scroll or drag</span><span class="lumen-manual-hint">Drag</span> to trace</label>
          <span class="lumen-ray-state">Incident ray</span>
          <input id="lumen-light-trace" type="range" min="0" max="100" step="1" value="0" aria-label="Trace the light through the prism">
          <div class="lumen-spectrum-key"><span>Red bends least</span><span>Violet bends most</span></div>
        </div>
      </figure>
      <div class="lumen-recall">
        <p class="lumen-subject">Grade 10 <span aria-hidden="true">/</span> Optics</p>
        <div class="lumen-leaves">
          <div id="lumen-recall-answer" class="lumen-leaf lumen-leaf-answer" aria-hidden="true">
            <h2 id="lumen-answer-title">Red bends <i>the least.</i></h2>
            <p><strong></strong>Glass slows red light the least. Look for the top ray.</p>
          </div>
          <div class="lumen-leaf lumen-leaf-question">
            <h2 id="study-material-title">Which colour bends <i>the least?</i></h2>
            <fieldset class="lumen-prediction" aria-labelledby="study-material-title lumen-prompt">
              <legend id="lumen-prompt">Pick a colour or turn the page.</legend>
              <div>
                <label><input type="radio" name="lumen-colour" value="green">Green</label>
                <label><input type="radio" name="lumen-colour" value="red">Red</label>
                <label><input type="radio" name="lumen-colour" value="violet">Violet</label>
              </div>
            </fieldset>
          </div>
        </div>
        <button type="button" class="lumen-turn" aria-expanded="false" aria-controls="lumen-recall-answer">
          <span>Turn for the answer</span><i aria-hidden="true">↗</i>
        </button>
      </div>
    </div>
    <div class="lumen-next"><a data-story-skip href="#story-links">Skip to app links <span aria-hidden="true">↓</span></a></div>
    <p class="study-assist" role="status" aria-atomic="true"></p>
  `;
  return section;
}

export function mountRecallBook(section) {
  const turn = section.querySelector('.lumen-turn');
  const question = section.querySelector('.lumen-leaf-question');
  const answer = section.querySelector('.lumen-leaf-answer');
  const choices = [...question.querySelectorAll('input')];
  const prediction = () => choices.find(input => input.checked)?.value;
  const feedback = {
    green: 'Green bends more. ',
    red: 'You’re right. ',
    violet: 'Violet bends the most. ',
  };
  const plate = section.querySelector('.lumen-prism-art');
  const litGlass = plate.querySelector('.lumen-lit-glass');
  const front = plate.querySelector('.lumen-wavefront');
  const slider = section.querySelector('#lumen-light-trace');
  const state = section.querySelector('.lumen-ray-state');
  const status = section.querySelector('[role="status"]');
  let lastReadout;
  let questionProgress = 0;

  // Coordinates are those of the 1200 × 960 optics plate. The ray refracts
  // at (413, 449) and leaves the glass along its sloping right-hand face.
  function renderPlate(progress) {
    // Leave a short incident ray visible at rest, then trace to the far edge.
    const x = 66 + progress * (1200 - 66);
    const redY = x < 413 ? 449 + (413 - x) * .112
      : x < 742 ? 449 + (x - 413) * 21 / 329 : 470 + (x - 742) * .21;
    const violetY = x < 413 ? redY
      : x < 751 ? 449 + (x - 413) * 38 / 338 : 487 + (x - 751) * .57;
    litGlass.style.clipPath = 'inset(0 ' + (100 - x / 12) + '% 0 0)';
    const length = Math.max(.008, (violetY - redY) / 960);
    front.style.transform = 'translate(' + x / 12 + '%, ' + redY / 9.6 + '%) scaleY(' + length + ')';
    plate.classList.toggle('has-arrived', x === 1200);
    return x;
  }

  // Preserve the trace and its controls while the answer shows a static plate.
  function draw(progress) {
    if (section.classList.contains('is-turned')) return;
    questionProgress = progress;
    const x = renderPlate(progress);
    const label = x < 413 ? 'Incident ray' : x < 747 ? 'Inside the prism' : 'Visible spectrum';
    if (state.textContent !== label) state.textContent = label;
    const percent = Math.round(progress * 100);
    const readout = label + ', ' + percent + '% traced';
    if (lastReadout !== readout) {
      slider.value = percent;
      slider.setAttribute('aria-valuetext', readout);
      lastReadout = readout;
    }
  }
  draw(0);
  const motion = mountStoryScroll(section, { id: 'lumen-prism', draw, distance: 1.85, scrollWhenOversized: true });
  function trace(progress) {
    if (!motion.seek(progress)) draw(progress);
  }
  slider.addEventListener('input', () => trace(Number(slider.value) / 100));

  function updateTurnLabel() {
    const prompt = prediction() ? 'Turn to check your answer' : 'Turn for the answer';
    turn.querySelector('span').textContent = section.classList.contains('is-turned') ? 'Back to the question' : prompt;
  }
  question.addEventListener('change', updateTurnLabel);

  function showAnswer(revealed) {
    if (revealed && question.contains(document.activeElement)) turn.focus({ preventScroll: true });
    section.classList.toggle('is-turned', revealed);
    if (revealed) renderPlate(1);
    else draw(questionProgress);
    turn.setAttribute('aria-expanded', String(revealed));
    question.inert = revealed;
    question.setAttribute('aria-hidden', String(revealed));
    answer.setAttribute('aria-hidden', String(!revealed));
    answer.querySelector('strong').textContent = feedback[prediction()] ?? '';
    section.setAttribute('aria-labelledby', revealed ? 'lumen-answer-title' : 'study-material-title');
    updateTurnLabel();
    turn.querySelector('i').textContent = revealed ? '↶' : '↗';
  }
  turn.addEventListener('click', event => {
    section.classList.toggle('turn-by-pointer', event.detail > 0);
    const revealed = !section.classList.contains('is-turned');
    showAnswer(revealed);
    status.textContent = revealed ? answer.textContent.trim().replace(/\s+/g, ' ') : '';
  });
  return {
    ...motion,
    capture() {
      return { ...motion.capture(), questionProgress, prediction: prediction(), revealed: section.classList.contains('is-turned') };
    },
    restore(saved) {
      motion.restore(saved);
      questionProgress = saved.questionProgress ?? saved.progress;
      for (const choice of choices) choice.checked = choice.value === saved.prediction;
      showAnswer(saved.revealed);
    },
  };
}
