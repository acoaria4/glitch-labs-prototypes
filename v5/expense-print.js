import { mountStoryScroll } from './story-scroll.js';

const purchases = [
  { time: '08:10', item: 'Filter coffee', amount: 35 },
  { time: '09:05', item: 'Bus fare', amount: 20 },
  { time: '13:15', item: 'Lunch', amount: 130 },
];
const money = value => '₹' + value;
const runningTotals = [];
for (const { amount } of purchases) runningTotals.push((runningTotals.at(-1) ?? 0) + amount);
const lunch = purchases.at(-1);
const intro = 'Morning coffee, a bus ride, then lunch. Print each purchase to see the total.';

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
        <p class="study-prose">${intro}</p>
        <div class="expense-print-controls">
          <button type="button" class="expense-feed" aria-controls="expense-tape">
            <span class="expense-feed-icon" aria-hidden="true">↓</span>
            <svg class="expense-split-icon" aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M9 16V12Q9 9 6 7L2 3M2 8V3H7M9 12Q9 9 12 7L16 3M11 3H16V8"/>
            </svg>
            <span data-feed-label>Print next purchase</span>
          </button>
          <span class="expense-print-count" data-print-count><span>1</span> of <span>${purchases.length}</span> printed</span>
          <button type="button" class="expense-restart" aria-controls="expense-tape" hidden>Start over</button>
        </div>
      </div>
      <div class="expense-printer">
        <div class="expense-print-head">
          <div class="expense-printer-brand"><img src="${new URL('./assets/expenses-288.webp', import.meta.url).href}" alt="" width="32" height="32" loading="lazy" decoding="async" fetchpriority="low"><span data-wordmark="expenses">Expenses<span class="name-dot" aria-hidden="true">.</span></span></div>
          <div class="expense-meter">
            <span>Total<br>paid</span>
            <div class="expense-register">
              <strong class="expense-slip-total">${money(runningTotals[0])}</strong>
            </div>
          </div>
        </div>
        <div class="expense-paper-path" id="expense-tape">
          <div class="expense-slip" style="--rows-retracted:${purchases.length - 1}">
            <ol class="expense-slip-lines" aria-label="Printed purchases, newest first">${entries}</ol>
            <dl class="expense-balance">
              <div><dt>Owed to you</dt><dd data-owed>${money(0)}</dd></div>
              <div><dt>Your spending</dt><dd data-spent>${money(runningTotals[0])}</dd></div>
            </dl>
            <div class="expense-slip-foot"><span class="expense-print-perf" aria-hidden="true"></span>INR</div>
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

export function mountExpensePrint(section, showResult) {
  const total = section.querySelector('.expense-slip-total');
  const tape = section.querySelector('.expense-slip');
  const lines = [...section.querySelectorAll('[data-purchase]')];
  const lunchLabel = lines[0].querySelector('b');
  const status = section.querySelector('[role="status"]');
  const label = section.querySelector('[data-feed-label]');
  const counter = section.querySelector('[data-print-count]');
  const copy = section.querySelector('.study-prose');
  const owed = section.querySelector('[data-owed]');
  const spent = section.querySelector('[data-spent]');
  const scrollNote = section.querySelector('[data-scroll-note]');
  const button = section.querySelector('.expense-feed');
  const restart = section.querySelector('.expense-restart');
  let count = 1;
  let shared = false;
  let feed = 0;

  function updateReceipt() {
    const complete = count === purchases.length;
    const paid = runningTotals[count - 1];
    const share = complete && shared ? lunch.amount / 2 : 0;
    lunchLabel.textContent = share ? `${lunch.item} (2 × ${money(share)})` : lunch.item;
    total.textContent = money(paid);
    owed.textContent = money(share);
    spent.textContent = money(paid - share);
    section.classList.toggle('is-complete', complete);
    if (section.classList.contains('is-shared') !== (share > 0)) {
      section.classList.toggle('is-shared', share > 0);
      if (share) {
        showResult(0, {
          title: `Where the other ${money(share)} went`,
          text: `Your friend’s half of lunch stays in the group balance. Only your ${money(share)} share counts towards your food spending.`,
        }, [`${money(paid)} paid.`, `${money(paid - share)} spent.`]);
      } else {
        showResult(0);
      }
    }
    if (!complete && document.activeElement === restart) button.focus({ preventScroll: true });
    restart.hidden = !complete;
    counter.hidden = complete;
    counter.firstElementChild.textContent = String(count);
    scrollNote.textContent = complete ? 'End of tape' : 'Scroll to feed the tape';
    if (!complete) {
      label.textContent = 'Print next purchase';
      copy.textContent = intro;
    } else {
      label.textContent = shared ? 'Undo split' : 'Split lunch';
      copy.textContent = shared
        ? `You paid ${money(paid)}. Your friend owes you ${money(share)}, so you spent ${money(paid - share)} today.`
        : `You paid for lunch. What if you split the ${money(lunch.amount)} bill equally with a friend?`;
    }
  }

  function draw(progress) {
    // Leave a short rest at each end so the first and last lines can be read.
    feed = Math.max(0, Math.min(1, (progress - .05) / .86));
    const fedRows = feed * (purchases.length - 1);
    tape.style.setProperty('--rows-retracted', purchases.length - 1 - fedRows);
    // Both the purchase name and its price start at the midpoint of their row.
    const printed = 1 + Math.round(fedRows);
    if (printed === count) return;
    count = printed;
    lines.forEach(line => line.setAttribute('aria-hidden', String(Number(line.dataset.purchase) >= count)));
    updateReceipt();
    const purchase = purchases[count - 1];
    const summary = `${purchase.item}, ${money(purchase.amount)}. Day total ${total.textContent}.`;
    status.textContent = count === purchases.length ? summary + ' ' + copy.textContent : summary;
  }

  const motion = mountStoryScroll(section, { id: 'expenses-receipt', draw, distance: 1.65 });
  function advance() {
    if (count === purchases.length) {
      // The lunch line can still be partly under the slot when the button appears.
      if (feed < 1) motion.seek(1, .24);
      shared = !shared;
      updateReceipt();
      status.textContent = shared ? copy.textContent : `Split undone. You spent ${spent.textContent} today.`;
      return;
    }
    const progress = count / (purchases.length - 1);
    if (!motion.seek(progress)) draw(progress);
  }
  function startOver() {
    shared = false;
    if (!motion.seek(0)) draw(0);
  }
  button.addEventListener('click', advance);
  restart.addEventListener('click', startOver);
  return {
    ...motion,
    capture() {
      return { ...motion.capture(), shared };
    },
    restore(saved) {
      shared = Boolean(saved.shared);
      motion.restore(saved);
    },
    destroy() {
      button.removeEventListener('click', advance);
      restart.removeEventListener('click', startOver);
      motion.destroy();
    },
  };
}
