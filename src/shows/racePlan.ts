import { between, ease, mix, progress } from './maths';

/** One runner's bursts and slow patches: how far ahead of the steady pace it is at its own times, in metres. */
export interface Run {
  times: readonly number[];
  ahead: readonly number[];
  /** How far past the line it goes, in metres. */
  beyond: number;
}

/** When the chosen one crosses the line. */
export const FINISH = 13;
/** How far the leader and the last are from the middle of the pack. More would leave a phone's screen. */
const SPREAD = 0.95;
/** The most a runner gains or loses in a second. Losing any faster would stop it. */
const GAIN = 2.2;
const LOSS = 1.25;
const LEAD_CHANGES = 5;

/** The steady pace, for the camera to follow, so that no one runner's burst moves the whole picture. */
export const PACE: Run = { times: [0, FINISH], ahead: [0, 0], beyond: 1.2 };

/** Every runner changes speed at times and by amounts of its own. */
function planRun(isChosen: boolean): Run {
  const times = [0];
  const ahead = [0];
  const lastPush = FINISH - between(1.2, 2.6);
  for (let time = between(0.4, 1.8); time < lastPush; time += between(0.6, 2.4)) {
    const [before = 0, from = 0] = [times.at(-1), ahead.at(-1)];
    const gap = time - before;
    times.push(time);
    // The further ahead it is, the likelier it is to tire, and the further behind, the likelier to burst.
    const change = between(-SPREAD, SPREAD) > from ? GAIN : -LOSS;
    ahead.push(Math.max(-SPREAD, Math.min(SPREAD, from + change * gap * between(0.3, 1))));
  }
  const behind = isChosen ? 0 : between(0.2, Math.min(1.3, LOSS * (FINISH - (times.at(-1) ?? 0)) - (ahead.at(-1) ?? 0)));
  return { times: [...times, FINISH], ahead: [...ahead, -behind], beyond: isChosen ? 2.4 : behind + between(0.1, 0.8) };
}

function leadChanges(runs: readonly Run[], length: number): number {
  let changes = 0;
  let leader = -1;
  for (let time = 1; time < FINISH; time += 0.1) {
    const at = runs.map((run) => whereAt(run, time, length));
    const now = at.indexOf(Math.max(...at));
    if (leader >= 0 && now !== leader) changes++;
    leader = now;
  }
  return changes;
}

/** Plans races until one has a lead that keeps changing. The chosen one always crosses first. */
export function planRace(count: number, chosen: number, length: number): Run[] {
  let best: Run[] = [];
  let most = -1;
  for (let attempt = 0; attempt < 200 && most < LEAD_CHANGES; attempt++) {
    const runs = Array.from({ length: count }, (_, index) => planRun(index === chosen));
    const changes = leadChanges(runs, length);
    if (changes > most) [best, most] = [runs, changes];
  }
  return best;
}

/** Metres from the start. After the finish, a runner slows to a stop. */
export function whereAt({ times, ahead, beyond }: Run, time: number, length: number): number {
  const pace = length / FINISH;
  const next = times.findIndex((at) => at > time);
  if (next < 0) return length + (ahead.at(-1) ?? 0) + beyond * (1 - Math.exp((-(time - FINISH) * pace) / beyond));
  const before = Math.max(0, next - 1);
  return time * pace + mix(ahead[before] ?? 0, ahead[next] ?? 0, ease(progress(time, times[before] ?? 0, times[next] ?? 1)));
}
