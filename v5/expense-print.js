import { mountStoryScroll } from './story-scroll.js';

const purchases = [
  { time: '08:10', item: 'Filter coffee', amount: 35 },
  { time: '09:05', item: 'Bus fare', amount: 20 },
  { time: '13:15', item: 'Lunch', amount: 130 },
];
const money = value => '₹' + value;
const runningTotals = [];
for (const { amount } of purchases) runningTotals.push((runningTotals.at(-1) ?? 0) + amount);

export function expensePrint() {
  const section = document.createElement('section');
  section.className = 'study-material expense-print';
  section.setAttribute('aria-labelledby', 'study-material-title');
  const total = runningTotals.at(-1);
  // The oldest entry is at the loose end. Each newer line emerges from the slot.
  const entries = purchases.map(({ time, item, amount }, index) => `
    <li class="expense-slip-line" data-purchase="${index}" aria-hidden="${index !== 0}">
      <span><time>${time}</time><b>${item}</b></span><strong>${money(amount)}</strong>
    </li>`).reverse().join('');
  section.innerHTML = `
    <div class="expense-print-spread">
      <div class="expense-print-copy">
        <h2 id="study-material-title">Where did <em>${money(total)}</em> go?</h2>
        <p class="study-prose">Morning coffee, a bus ride, then lunch. Follow one day’s spending down the receipt.</p>
        <div class="expense-print-controls">
          <button type="button" class="expense-feed" aria-controls="expense-tape">
            <span class="expense-feed-icon" aria-hidden="true">↓</span><span data-feed-label>Print next purchase</span>
          </button>
          <span class="expense-print-count" data-print-count><span>1</span> of <span>${purchases.length}</span> printed</span>
        </div>
      </div>
      <div class="expense-printer">
        <div class="expense-print-head">
          <div class="expense-printer-brand"><img src="${new URL('./assets/expenses-288.webp', import.meta.url).href}" alt="" width="32" height="32" loading="lazy" decoding="async" fetchpriority="low"><span data-wordmark="expenses">Expenses<span class="name-dot" aria-hidden="true">.</span></span></div>
          <div class="expense-meter">
            <span>Day<br>total</span>
            <div class="expense-register">
              <strong class="expense-slip-total">${money(runningTotals[0])}</strong>
            </div>
          </div>
        </div>
        <div class="expense-paper-path" id="expense-tape">
          <div class="expense-slip" style="--rows-retracted:${purchases.length - 1}">
            <ol class="expense-slip-lines" aria-label="Printed purchases, newest first">${entries}</ol>
            <div class="expense-slip-foot"><span>Spend log</span><span>INR</span></div>
            <div class="expense-print-perf" aria-hidden="true"></div>
          </div>
        </div>
      </div>
    </div>
    <div class="expense-print-foot">
      <span class="expense-scroll-note"><span data-scroll-note>Scroll to feed the tape</span> <span aria-hidden="true">↓</span></span>
      <a href="#story-links" data-story-skip>Skip to app links <span aria-hidden="true">↘</span></a>
    </div>
    <p class="study-assist" role="status"></p>`;
  return section;
}

export function mountExpensePrint(section) {
  const total = section.querySelector('.expense-slip-total');
  const tape = section.querySelector('.expense-slip');
  const lines = [...section.querySelectorAll('[data-purchase]')];
  const status = section.querySelector('[role="status"]');
  const label = section.querySelector('[data-feed-label]');
  const countLabel = section.querySelector('[data-print-count] > span');
  const scrollNote = section.querySelector('[data-scroll-note]');
  const button = section.querySelector('.expense-feed');
  let count = 1;

  function draw(progress) {
    // Leave a short rest at each end so the first and last lines can be read.
    const feed = Math.max(0, Math.min(1, (progress - .05) / .86));
    const fedRows = feed * (purchases.length - 1);
    tape.style.setProperty('--rows-retracted', purchases.length - 1 - fedRows);
    // Both the purchase name and its price start at the midpoint of their row.
    const printed = 1 + Math.round(fedRows);
    if (printed === count) return;
    count = printed;
    lines.forEach(line => line.setAttribute('aria-hidden', String(Number(line.dataset.purchase) >= count)));
    total.textContent = money(runningTotals[count - 1]);
    label.textContent = count === purchases.length ? 'Start a new tape' : 'Print next purchase';
    countLabel.textContent = String(count);
    scrollNote.textContent = count === purchases.length ? 'End of tape' : 'Scroll to feed the tape';
    const purchase = purchases[count - 1];
    status.textContent = purchase.item + ', ' + money(purchase.amount) + '. Day total ' + total.textContent + '.';
  }

  const motion = mountStoryScroll(section, { id: 'expenses-receipt', draw, distance: 1.65 });
  function printNext() {
    const next = count === purchases.length ? 0 : count;
    const progress = next / (purchases.length - 1);
    if (!motion.seek(progress)) draw(progress);
  }
  button.addEventListener('click', printNext);
  return {
    ...motion,
    destroy() {
      button.removeEventListener('click', printNext);
      motion.destroy();
    },
  };
}
