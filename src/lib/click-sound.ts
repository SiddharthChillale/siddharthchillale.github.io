// The dial's click, synthesised with the Web Audio API so there is no audio file
// to load: a very short burst of filtered noise for the strike, and a brief
// falling tone for the body of the knob.

/** 0..100. The curve below keeps the steps even to the ear. */
const VOLUME = 60;
const GAIN = (VOLUME / 100) ** 2 * 0.8;

let context: AudioContext | null = null;
let noise: AudioBuffer | null = null;

/** A gain node that jumps to `peak` and dies away over `decay` seconds. */
function envelope(ac: AudioContext, at: number, peak: number, decay: number) {
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(peak * GAIN, at + 0.001);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  gain.connect(ac.destination);
  return gain;
}

/**
 * Plays one detent click. Call it from a click or key handler: browsers only
 * let audio start in response to the visitor. It is silent where Web Audio is
 * unavailable.
 */
export function playClick() {
  if (!window.AudioContext) return;
  context ??= new AudioContext();
  const ac = context;
  if (ac.state !== 'running') void ac.resume();
  const at = ac.currentTime + 0.01;

  if (!noise) {
    noise = ac.createBuffer(1, Math.ceil(ac.sampleRate / 10), ac.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const strike = ac.createBufferSource();
  strike.buffer = noise;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 3400;
  filter.Q.value = 2.5;
  strike.connect(filter).connect(envelope(ac, at, 1.4, 0.018));
  strike.start(at);
  strike.stop(at + 0.04);

  const body = ac.createOscillator();
  body.frequency.setValueAtTime(1900, at);
  body.frequency.exponentialRampToValueAtTime(1300, at + 0.02);
  body.connect(envelope(ac, at, 0.35, 0.02));
  body.start(at);
  body.stop(at + 0.04);
}
