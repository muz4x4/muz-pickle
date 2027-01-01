import { between, ease, mix, progress } from './maths';

/** One runner's fast runs and slow spells: how far ahead of the steady pace it is at its own times, in metres. */
export interface Run {
  times: readonly number[];
  ahead: readonly number[];
  /** How far past the line it goes, in metres. */
  beyond: number;
}

/** When the chosen one crosses the line. */
export const FINISH = 13;
/** How far ahead of the steady pace, and behind it, a runner may be. The last can drop out of the picture and still win. */
const FRONT = 1.6;
const REAR = 2.5;
/** What a runner gains in a second of a fast run, or loses in a slow spell, at least and at most. Losing any faster would stop it. */
const GAIN = [0.7, 2.2] as const;
const LOSS = [0.5, 1.25] as const;
/** How long those last. Most are short, and a few are very long. */
const spell = () => 0.5 + 4 * Math.random() ** 1.6;
const LEAD_CHANGES = 5;

/** The steady pace, which the runners are ahead of or behind. */
export const PACE: Run = { times: [0, FINISH], ahead: [0, 0], beyond: 1.2 };

/** Every runner has fast runs and slow spells in turn, with lengths and speeds of their own. */
function planRun(isChosen: boolean): Run {
  const times = [0];
  const ahead = [0];
  const lastPush = FINISH - between(1.2, 2.6);
  let isFast = Math.random() < 0.5;
  for (let time = 0, from = 0; time < lastPush; isFast = !isFast) {
    const room = isFast ? FRONT - from : REAR + from;
    const [least, most] = isFast ? GAIN : LOSS;
    // It ends sooner if it would leave the pack, so that nobody seems stuck at one place in it.
    const lasts = Math.min(spell(), Math.max(0.3, room / least), lastPush - time);
    const change = Math.min(room, between(least, most) * lasts);
    time += lasts;
    // Near the end nobody may be so far ahead that it couldn't be passed by the line.
    from = Math.min(from + (isFast ? change : -change), LOSS[1] * (FINISH - time) - 0.4);
    times.push(time);
    ahead.push(from);
  }
  const behind = isChosen ? 0 : between(0.2, Math.min(1.3, LOSS[1] * (FINISH - (times.at(-1) ?? 0)) - (ahead.at(-1) ?? 0)));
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
