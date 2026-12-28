import { between } from './maths';

export interface Run {
  /** When it crosses the line, counted from the start. */
  seconds: number;
  /** Its surges and rests on the way, as a share of the track. They are nothing at the start and at the line. */
  surges: readonly number[];
  /** How far past the line it goes, in metres. */
  beyond: number;
}

const FIRST = 10.5;

/** The chosen one crosses first. The others follow, the nearest only just behind. */
export function runTimes(count: number, chosen: number): Run[] {
  return Array.from({ length: count }, (_, index) => ({
    seconds: index === chosen ? FIRST : FIRST + between(0.25, 1.5),
    surges: [between(-0.04, 0.04), between(-0.02, 0.02), between(-0.012, 0.012)],
    beyond: index === chosen ? 2.4 : between(0.1, 0.8),
  }));
}

/** Metres from the start. Past the line, a runner slows to a stop. */
export function whereAt({ seconds, surges, beyond }: Run, time: number, length: number): number {
  const part = time / seconds;
  if (part >= 1) return length + beyond * (1 - Math.exp((-(time - seconds) * length) / seconds / beyond));
  const gathersSpeed = part - 0.035 * (1 - Math.exp(-part / 0.035)) * (1 - part);
  const surge = surges.reduce((sum, size, index) => sum + size * Math.sin(Math.PI * (index + 1) * part), 0) * Math.min(1, part * 8);
  return length * Math.min(0.995, Math.max(0, gathersSpeed + surge));
}
