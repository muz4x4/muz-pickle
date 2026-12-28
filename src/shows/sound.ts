const FADE_IN = 0.3;
const FADE_OUT = 1.5;
/** The part of `cheering` that joins up with itself, in seconds. */
const LOOP = { loopStart: 1, loopEnd: 10 };

let context: AudioContext | undefined;
let volume: GainNode | undefined;
let isMuted = false;
const buffers = new Map<string, Promise<AudioBuffer | null>>();
const playing = new Set<AudioBufferSourceNode>();

/**
 * Browsers allow sound only from a tap, so this must be called inside one, before anything slow.
 * It also brings sound back after a call, or after the phone was locked.
 */
export function wakeSound(): void {
  if (!context) {
    context = new AudioContext();
    volume = context.createGain();
    volume.connect(context.destination);
    muteSound(isMuted);
  }
  if (context.state !== 'running') void context.resume().catch(() => undefined);
}

export function muteSound(mute: boolean): void {
  isMuted = mute;
  if (volume) volume.gain.value = mute ? 0 : 1;
}

/** A sound that can't be loaded is left out: the show goes on without it. */
function load(name: string): Promise<AudioBuffer | null> {
  const known = buffers.get(name);
  if (known) return known;
  const loading = fetch(`${import.meta.env.BASE_URL}sounds/${name}.mp3`)
    .then((response) => response.arrayBuffer())
    .then((data) => context?.decodeAudioData(data) ?? null)
    .catch(() => null)
    .then((buffer) => {
      if (!buffer) buffers.delete(name);
      return buffer;
    });
  buffers.set(name, loading);
  return loading;
}

export const loadSounds = (names: readonly string[]) => Promise.all(names.map(load));

/** `rate` changes the pitch, so that one recording can sound like many. `lasting` fades it in, then out by then. */
export async function playSound(name: string, { loudness = 1, rate = 1, lasting = 0, loops = false } = {}): Promise<AudioBufferSourceNode | undefined> {
  const buffer = await load(name);
  if (!buffer || !context || !volume) return undefined;
  const source = new AudioBufferSourceNode(context, { buffer, playbackRate: rate });
  const gain = new GainNode(context, { gain: loudness });
  if (lasting) {
    const now = context.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(loudness, now + FADE_IN);
    gain.gain.setValueAtTime(loudness, now + lasting - FADE_OUT);
    gain.gain.linearRampToValueAtTime(0, now + lasting);
  }
  if (loops) Object.assign(source, { loop: true, ...LOOP });
  source.connect(gain).connect(volume);
  source.start();
  playing.add(source);
  source.onended = () => playing.delete(source);
  return source;
}

/** The crowd claps and cheers until the function it gives back is called. */
export function cheer(): () => void {
  const cheering = playSound('cheering', { loudness: 0.7, loops: true });
  return () => void cheering.then((source) => source?.stop());
}

/** Out of sight, Pickle is quiet. Shows wait too, so sound and picture stay together. */
export function restSound(): void {
  void (document.hidden ? context?.suspend() : context?.resume())?.catch(() => undefined);
}

export function stopSounds(): void {
  playing.forEach((source) => source.stop());
}
