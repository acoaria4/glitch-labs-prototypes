// A quiet sustained chord changes voicing as the visitor chooses an object.
// The audio graph is created only after the first explicit sound gesture.
const chords = {
  collection: [130.81, 196, 293.66],
  expenses: [110, 164.81, 246.94],
  aura: [146.83, 220, 329.63],
  lumen: [174.61, 261.63, 392]
};

export function createSound(controls) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  let context, volume, voices;
  let enabled = false;
  let current = 'collection';
  let muteTimer;

  function build() {
    context = new Audio();
    volume = context.createGain();
    volume.gain.value = 0;
    volume.connect(context.destination);
    voices = chords[current].map((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.value = [.48, .22, .085][index];
      oscillator.connect(gain).connect(volume);
      oscillator.start();
      return oscillator;
    });
  }

  function synchronize() {
    controls.forEach(control => {
      control.setAttribute('aria-pressed', String(enabled));
      control.querySelector('.sound-state').textContent = enabled ? 'Sound on' : 'Sound off';
    });
    clearTimeout(muteTimer);
    if (!context) return;
    const audible = enabled && !document.hidden;
    volume.gain.setTargetAtTime(audible ? .085 : 0, context.currentTime, .12);
    if (audible) {
      context.resume().catch(() => {
        enabled = false;
        synchronize();
      });
    } else {
      muteTimer = setTimeout(() => context.suspend().catch(() => {}), 550);
    }
  }

  controls.forEach(control => {
    if (!Audio) { control.hidden = true; return; }
    control.addEventListener('click', () => {
      try {
        if (!context) build();
        enabled = !enabled;
        synchronize();
      } catch {
        controls.forEach(item => { item.hidden = true; });
      }
    });
  });
  document.addEventListener('visibilitychange', synchronize);
  return function tune(app) {
    current = chords[app] ? app : 'collection';
    voices?.forEach((voice, index) => {
      voice.frequency.setTargetAtTime(chords[current][index], context.currentTime, .35);
    });
  };
}
