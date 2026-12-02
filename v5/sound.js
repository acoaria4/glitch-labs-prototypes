// Notes are [onset in seconds, MIDI pitch, touch]. Partials are
// [frequency ratio, relative level, decay in seconds].
const scores = {
  collection: {
    attack: .016,
    partials: [[1, 1, 1.05], [2, .24, .42], [3, .13, .19]],
    notes: [[0, 62, .75], [.26, 69, .62], [.65, 76, .56], [1.06, 74, .78]],
  },
  expenses: {
    attack: .006,
    partials: [[1, 1, .57], [3.94, .24, .16], [8.9, .09, .075]],
    notes: [[0, 62, .78], [.17, 69, .5], [.49, 66, .84]],
  },
  aura: {
    attack: .023,
    partials: [[1, 1, 1.52], [2.71, .22, .87], [4.14, .085, .48]],
    notes: [[0, 69, .7], [.51, 76, .54], [1.17, 71, .76]],
  },
  lumen: {
    attack: .008,
    partials: [[1, 1, .74], [2, .4, .44], [3, .21, .20], [5, .1, .12]],
    notes: [[0, 66, .73], [.15, 69, .52], [.37, 74, .65], [.71, 76, .72]],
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
    output.gain.value = .25;
    output.connect(context.destination);
    // A single quiet early reflection keeps the small instruments in the same room.
    reflection = context.createDelay(.2);
    reflection.delayTime.value = .085;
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

  function play() {
    if (!enabled || document.hidden || context.state !== 'running' || lastHeard === current) return;
    release();
    lastHeard = current;
    const { attack, partials, notes } = scores[current];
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
          if (phrase?.bus === bus) phrase = null;
        };
        voice.start(onset);
        voice.stop(onset + attack + decay + .01);
      }
    }
  }

  function synchronize() {
    const request = ++revision;
    controls.forEach(control => {
      control.setAttribute('aria-pressed', String(enabled));
      control.querySelector('.sound-state').textContent = enabled ? 'Sound on' : 'Sound off';
    });
    clearTimeout(cueTimer);
    clearTimeout(suspendTimer);
    if (!context) return;
    if (enabled && !document.hidden) {
      // Invoke resume within the enabling gesture so WebKit can unlock output.
      context.resume().then(() => {
        if (request === revision) play();
      }).catch(() => {
        if (request !== revision) return;
        enabled = false;
        synchronize();
      });
    } else {
      lastHeard = null;
      release();
      suspendTimer = setTimeout(() => context.suspend().catch(() => {}), 165);
    }
  }

  for (const control of controls) {
    if (!Audio) { control.hidden = true; continue; }
    control.addEventListener('click', () => {
      try {
        if (!context) build();
        enabled = !enabled;
        synchronize();
      } catch {
        controls.forEach(item => { item.hidden = true; });
      }
    });
  }
  document.addEventListener('visibilitychange', synchronize);
  return function tune(app) {
    const next = Object.hasOwn(scores, app) ? app : 'collection';
    if (next === current) return;
    current = next;
    clearTimeout(cueTimer);
    // Give a passing pointer and focus restoration time to settle on one destination.
    if (enabled && !document.hidden) cueTimer = setTimeout(play, 110);
  };
}
