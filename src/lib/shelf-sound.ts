// The shelf's three sounds: recorded foley (public/sounds/shelf/), played with
// the Web Audio API. Browsers only start audio after a press or a lifted finger,
// so anything before the first one is silent.

const FILES = {
  nudge: ['nudge-1', 'nudge-2', 'nudge-3'],
  open: ['open'],
  close: ['close'],
};
type Name = keyof typeof FILES;

/** Master level. */
const GAIN = 0.18;
const MUTE_KEY = 'shelf-muted';

let context: AudioContext | null = null;
let master: GainNode | null = null;
const buffers: Partial<Record<Name, AudioBuffer[]>> = {};
let turn = 0;

export function isMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setMuted(muted: boolean) {
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // Private windows may refuse storage; the choice then lasts until reload.
  }
}

/** Call from a press or key handler. Loads the recordings the first time. */
export function unlockSound() {
  if (!window.AudioContext || isMuted()) return;
  if (!context) {
    const ac = (context = new AudioContext());
    master = ac.createGain();
    master.gain.value = GAIN;
    master.connect(ac.destination);
    for (const [name, files] of Object.entries(FILES) as [Name, string[]][]) {
      buffers[name] = [];
      files.forEach(async (file, i) => {
        try {
          const response = await fetch(`/sounds/shelf/${file}.mp3`);
          buffers[name]![i] = await ac.decodeAudioData(await response.arrayBuffer());
        } catch {
          // A missing sound is silence, not an error.
        }
      });
    }
  }
  if (context.state !== 'running') void context.resume();
}

/** The loudest instant of a clip, in seconds. */
const peaks = new WeakMap<AudioBuffer, number>();
function peak(buffer: AudioBuffer) {
  let at = peaks.get(buffer);
  if (at === undefined) {
    const data = buffer.getChannelData(0);
    let loudest = 0;
    for (let i = 1; i < data.length; i++) {
      if (Math.abs(data[i]) > Math.abs(data[loudest])) loudest = i;
    }
    at = loudest / buffer.sampleRate;
    peaks.set(buffer, at);
  }
  return at;
}

/**
 * Plays a sound at `rate`. With `land`, the clip is delayed so that its loudest
 * instant falls that many seconds from now.
 */
export function playSound(name: Name, { rate = 1, land }: { rate?: number; land?: number } = {}) {
  if (!context || !master || context.state !== 'running' || isMuted()) return;
  const loaded = buffers[name]?.filter(Boolean);
  if (!loaded?.length) return;
  const buffer = loaded[turn++ % loaded.length];
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  source.connect(master);
  const delay = land === undefined ? 0 : Math.max(0, land - peak(buffer));
  source.start(context.currentTime + delay);
}
