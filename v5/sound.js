// D–A opens every phrase. The studio resolves to the octave, while each
// product has its own ending and timbre. Partials are [ratio, level, decay].
const scores = {
  collection: {
    ending: 74,
    attack: .016,
    partials: [[1, 1, .95], [2, .24, .42], [3, .13, .19]],
  },
  expenses: {
    ending: 66,
    attack: .006,
    partials: [[1, 1, .65], [3.94, .24, .16], [8.9, .09, .075]],
  },
  aura: {
    ending: 76,
    attack: .021,
    partials: [[1, 1, 1.18], [2.71, .16, .63], [4.14, .075, .35]],
  },
  lumen: {
    ending: 71,
    attack: .008,
    partials: [[1, 1, .78], [2, .35, .37], [3, .18, .20], [5, .09, .12]],
  },
};

export function createSound(controls) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  let context, output, reflection, phrase;
  let enabled = false;
  let current = 'collection';
  let lastHeard = null;
  let cueTimer, suspendTimer;
  let revision = 0;

  function build() {
    context = new Audio();
    output = context.createGain();
    output.gain.value = .16;
    output.connect(context.destination);
    // A single quiet early reflection keeps the small instruments in the same room.
    reflection = context.createDelay(.2);
    reflection.delayTime.value = .048;
    const wet = context.createGain();
    wet.gain.value = .11;
    reflection.connect(wet).connect(output);
  }

  function release() {
    if (!phrase) return;
    const now = context.currentTime;
    phrase.bus.gain.setTargetAtTime(0, now, .012);
    for (const voice of phrase.voices) voice.stop(now + .065);
    phrase = null;
  }

  function suspendAfterTail() {
    clearTimeout(suspendTimer);
    suspendTimer = setTimeout(() => context.suspend().catch(() => {}), 165);
  }

  function play() {
    release();
    lastHeard = current;
    const { attack, partials, ending } = scores[current];
    // After the hover delay, the last note lands near the title's arrival.
    const notes = [[0, 62, .76], [.085, 69, .5], [.195, ending, .68]];
    const start = context.currentTime + .015;
    const bus = context.createGain();
    bus.connect(output);
    bus.connect(reflection);
    const voices = new Set();
    phrase = { bus, voices };

    for (const [offset, pitch, touch] of notes) {
      const onset = start + offset;
      const fundamental = 440 * 2 ** ((pitch - 69) / 12);
      for (const [ratio, level, decay] of partials) {
        const voice = context.createOscillator();
        const envelope = context.createGain();
        envelope.gain.setValueAtTime(0, onset);
        envelope.gain.linearRampToValueAtTime(touch * level, onset + attack);
        envelope.gain.exponentialRampToValueAtTime(.0001, onset + attack + decay);
        voice.frequency.value = fundamental * ratio;
        voice.connect(envelope).connect(bus);
        voices.add(voice);
        voice.onended = () => {
          voice.disconnect();
          envelope.disconnect();
          voices.delete(voice);
          if (voices.size) return;
          bus.disconnect();
          if (phrase?.bus === bus) {
            phrase = null;
            suspendAfterTail();
          }
        };
        voice.start(onset);
        voice.stop(onset + attack + decay + .01);
      }
    }
  }

  function cue() {
    if (!enabled || document.hidden) return;
    clearTimeout(suspendTimer);
    const request = ++revision;
    // Resume directly in the enabling gesture to unlock output on WebKit.
    context.resume().then(() => {
      if (request === revision && context.state === 'running') play();
    }).catch(() => {
      if (request === revision) setEnabled(false);
    });
  }

  function quiet() {
    ++revision;
    clearTimeout(cueTimer);
    lastHeard = null;
    if (!context) return;
    release();
    suspendAfterTail();
  }

  function setEnabled(on) {
    enabled = on;
    controls.forEach(control => {
      control.setAttribute('aria-pressed', String(enabled));
      control.querySelector('.sound-state').textContent = enabled ? 'Sound on' : 'Sound off';
    });
    if (enabled) cue();
    else quiet();
  }

  for (const control of controls) {
    if (!Audio) { control.hidden = true; continue; }
    control.addEventListener('click', () => {
      try {
        if (!context) build();
        setEnabled(!enabled);
      } catch {
        controls.forEach(item => { item.hidden = true; });
      }
    });
  }
  document.addEventListener('visibilitychange', () => {
    if (enabled && document.hidden) quiet();
  });
  return function tune(app) {
    const next = Object.hasOwn(scores, app) ? app : 'collection';
    if (next === current) return;
    current = next;
    if (!enabled || document.hidden) return;
    ++revision;
    clearTimeout(cueTimer);
    // Opening a tile briefly clears its hover before the cover takes over.
    // Remember the sound through that transition so it plays only once.
    if (next === 'collection') {
      cueTimer = setTimeout(() => { lastHeard = null; }, 350);
      if (!phrase) suspendAfterTail();
    } else if (next !== lastHeard) cueTimer = setTimeout(cue, 90);
  };
}
