const chapters = {
  expenses: {
    name: 'Expenses',
    material: 'Champagne on obsidian.',
    description: 'A single metal stroke folds into an E. Nine small studs finish its edge. Drag across the artwork to follow the line through the dark surface.',
    practice: 'Dinner, shared.',
    introduction: 'One friend picks up the bill. Change the number at the table to see how Expenses divides the cost and tracks what the payer gets back.',
    task: expenseStudy,
  },
  aura: {
    name: 'AURA',
    material: 'A crescent in ivory.',
    description: 'A warm orb rests in the curve of a crescent. Drag across the artwork to see how the two shapes meet.',
    practice: 'Reading the sky.',
    introduction: 'A South Indian birth chart gives each of the twelve signs a fixed place. Locate the Moon, Sun and Venus in AURA’s sample chart for Chennai.',
    task: chartStudy,
  },
  lumen: {
    name: 'Lumen',
    material: 'A book in enamel.',
    description: 'Blue and gold pages open beneath three small stars. Drag across the artwork to see the lines that give the open book its shape.',
    practice: 'Half the angle.',
    introduction: 'Lumen pairs each revision question with an explanation. Try this one from its Grade 9 mathematics collection.',
    task: geometryStudy,
  },
};
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function makeElement(html) {
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  return template.content.firstElementChild;
}

function materialStudy(id, chapter) {
  const section = makeElement(`
    <section class="study-material" aria-labelledby="study-material-title">
      <div class="study-spread">
        <div class="study-text">
          <p class="study-kicker">The artwork</p>
          <h2 id="study-material-title">${chapter.material}</h2>
          <p class="study-prose">${chapter.description}</p>
        </div>
        <figure class="study-comparison">
          <div class="study-plate">
            <div class="study-drawing" aria-hidden="true">
              <img src="assets/studies/${id}-contour.webp" alt="" loading="lazy" width="768" height="768">
            </div>
            <div class="study-finish" aria-hidden="true">
              <img src="assets/${id}.webp" alt="" loading="lazy" width="1254" height="1254">
            </div>
            <div class="study-divider" aria-hidden="true"><span>‹ &nbsp; ›</span></div>
            <input class="study-range" type="range" min="0" max="100" value="50"
              aria-label="Compare the finished ${chapter.name} artwork with its contour drawing"
              aria-valuetext="50 percent finished artwork">
          </div>
          <figcaption><span>Finished artwork</span><span>Contour study</span></figcaption>
        </figure>
      </div>
    </section>
  `);
  const plate = section.querySelector('.study-plate');
  const slider = section.querySelector('.study-range');
  let manual = false;
  let lastFinish = 50;

  function setFinish(finish) {
    if (finish === lastFinish) return;
    lastFinish = finish;
    plate.style.setProperty('--finish', finish + '%');
    slider.value = String(Math.round(finish));
    slider.setAttribute('aria-valuetext', slider.value + ' percent finished artwork');
  }

  function updateReveal() {
    if (manual) return;
    if (reducedMotion.matches) {
      setFinish(50);
      return;
    }
    const bounds = plate.getBoundingClientRect();
    const travel = Math.max(1, Math.min(bounds.height, innerHeight * .77));
    const progress = Math.max(0, Math.min(1, (innerHeight - bounds.top) / travel));
    const eased = progress * progress * (3 - 2 * progress);
    setFinish(Math.round((94 - 44 * eased) * 10) / 10);
  }

  slider.addEventListener('input', () => {
    manual = true;
    setFinish(slider.valueAsNumber);
  });
  return { section, updateReveal };
}

function taskSection(chapter, plateMarkup, controlsMarkup) {
  return makeElement(`
    <section class="study-task" aria-labelledby="study-task-title">
      <div class="study-spread">
        <div class="study-text">
          <p class="study-kicker">${chapter.name} in use</p>
          <h2 id="study-task-title">${chapter.practice}</h2>
          <p class="study-prose">${chapter.introduction}</p>
          ${controlsMarkup}
        </div>
        <div class="study-specimen">${plateMarkup}</div>
      </div>
    </section>
  `);
}

function choiceGroup(legend, name, choices, defaultValue) {
  const labels = choices.map(({ value, label }) => `
    <label>
      <input type="radio" name="${name}" value="${value}" ${value === defaultValue ? 'checked' : ''}>
      <span>${label}</span>
    </label>
  `).join('');
  return `<fieldset class="study-options"><legend>${legend}</legend><div class="study-choices">${labels}</div></fieldset>`;
}

function expenseStudy(chapter) {
  const people = [2, 3, 4].map(count => ({ value: String(count), label: String(count) }));
  const section = taskSection(chapter, `
    <div class="study-receipt">
      <p class="study-print-label">Shared expense</p>
      <p class="study-print-title">Dinner bill</p>
      <div class="study-receipt-line"><span>Food</span><span>₹820</span></div>
      <div class="study-receipt-line"><span>Drinks</span><span>₹140</span></div>
      <div class="study-total"><span>Total paid</span><strong>₹960</strong></div>
      <div class="study-share"><span>Each person’s share</span><strong data-share>₹320</strong></div>
      <p class="study-balance" data-balance>Two friends owe the payer ₹640 in total.</p>
    </div>`, choiceGroup('People at the table', 'study-guests', people, '3'));
  const status = makeElement('<p class="study-assist" role="status"></p>');
  section.append(status);
  section.querySelector('fieldset').addEventListener('change', event => {
    const count = Number(event.target.value);
    const share = 960 / count;
    const payers = ['One friend owes', 'Two friends owe', 'Three friends owe'];
    const balance = `${payers[count - 2]} the payer ₹${960 - share} in total.`;
    section.querySelector('[data-share]').textContent = '₹' + share;
    section.querySelector('[data-balance]').textContent = balance;
    status.textContent = `₹${share} per person. ${balance}`;
  });
  return section;
}

// Fixed positions and sample values follow AURA's SouthIndianChart and bundled demoChart.
const signs = [
  ['Meenam', 'Pisces', '♓'], ['Mesham', 'Aries', '♈'], ['Rishabam', 'Taurus', '♉'],
  ['Midhunam', 'Gemini', '♊'], ['Kumbam', 'Aquarius', '♒'], ['Kadagam', 'Cancer', '♋'],
  ['Magaram', 'Capricorn', '♑'], ['Simmam', 'Leo', '♌'], ['Dhanusu', 'Sagittarius', '♐'],
  ['Viruchigam', 'Scorpio', '♏'], ['Thulam', 'Libra', '♎'], ['Kanni', 'Virgo', '♍'],
];
const planets = {
  Moon: { rasi: 'Dhanusu', degree: '27.80°' },
  Sun: { rasi: 'Rishabam', degree: '0.23°' },
  Venus: { rasi: 'Meenam', degree: '18.57°' },
};

function chartStudy(chapter) {
  const cells = signs.map(([rasi, english, glyph]) => `
    <div class="study-sign" data-rasi="${rasi}">
      <span class="study-glyph" aria-hidden="true">${glyph}︎</span><span>${english}</span>
    </div>`).join('');
  const choices = Object.keys(planets).map(label => ({ value: label, label }));
  const section = taskSection(chapter, `
    <div class="study-chart">
      <p class="study-print-label">South Indian Rāśi chart</p>
      <div class="study-chart-grid">
        <div class="study-chart-core"><span class="study-print-label" data-planet></span><strong data-rasi-name></strong><span data-degree></span></div>
        ${cells}
      </div>
      <p class="study-print-caption">Chennai, 15 May 1990 <span>06:30 IST</span></p>
    </div>`, choiceGroup('Choose a placement', 'study-planet', choices, 'Moon'));
  const status = makeElement('<p class="study-assist" role="status"></p>');
  section.append(status);
  function select(planet) {
    const { rasi, degree } = planets[planet];
    const english = signs.find(sign => sign[0] === rasi)[1];
    section.querySelector('[data-planet]').textContent = planet;
    section.querySelector('[data-rasi-name]').textContent = rasi;
    section.querySelector('[data-degree]').textContent = english + ' · ' + degree;
    for (const cell of section.querySelectorAll('[data-rasi]')) {
      cell.classList.toggle('is-marked', cell.dataset.rasi === rasi);
    }
    status.textContent = `${planet} is in ${rasi}, ${english}, at ${degree}.`;
  }
  section.querySelector('fieldset').addEventListener('change', event => select(event.target.value));
  select('Moon');
  return section;
}

// Grade 9 Lumen question lumen-g9-math-8-009, including its four answer options.
function geometryStudy(chapter) {
  const section = taskSection(chapter, `
    <div class="study-notebook">
      <p class="study-print-label">Geometry <span>Grade 9</span></p>
      <div class="study-construction" aria-hidden="true">
        <i class="study-arc"></i><i class="study-ray"></i><i class="study-ray oblique"></i>
        <i class="study-ray bisector"></i><i class="study-vertex"></i>
        <span class="angle-whole">60°</span><span class="angle-half">30°</span>
      </div>
      <p class="study-proof" data-proof>One angle. Two equal parts.</p>
    </div>`, `
    <fieldset class="study-options">
      <legend>An angle of 60° is bisected. Find either smaller angle.</legend>
      <div class="study-choices">
        ${['30°', '60°', '120°', '20°'].map(answer => `<button type="button" data-answer="${answer}" aria-pressed="false">${answer}</button>`).join('')}
      </div>
    </fieldset>
    <p class="study-answer" role="status"></p>
  `);
  section.querySelector('.study-choices').addEventListener('click', event => {
    const choice = event.target.closest('[data-answer]');
    if (!choice) return;
    section.querySelector('.study-notebook').classList.add('is-solved');
    const correct = choice.dataset.answer === '30°';
    for (const answer of section.querySelectorAll('[data-answer]')) {
      answer.setAttribute('aria-pressed', String(answer === choice));
    }
    section.querySelector('.study-answer').textContent = correct
      ? 'Correct. An angle bisector divides the angle into two equal parts.'
      : 'Each smaller angle is 30°. An angle bisector divides the angle into two equal parts.';
    section.querySelector('[data-proof]').textContent = '60° ÷ 2 = 30°';
  });
  return section;
}

export function renderStory(appId, container) {
  const chapter = chapters[appId];
  if (!chapter) {
    container.replaceChildren();
    return;
  }
  const closing = makeElement(`
    <nav class="study-close" aria-label="${chapter.name} story links">
      <a class="study-product-link" href="https://theglitchlabs.com/${appId}/">Explore ${chapter.name} <span aria-hidden="true">↗</span></a>
      <a class="study-return" href="#collection">Back to the collection <span aria-hidden="true">↩</span></a>
    </nav>`);
  const material = materialStudy(appId, chapter);
  container.replaceChildren(material.section, chapter.task(chapter), closing);
  material.updateReveal();
  return material.updateReveal;
}
