import { Vector3 } from 'three';
import { between } from './maths';

export interface MixedBall {
  at: Vector3;
  speed: Vector3;
}

const BOUNCE = 0.72;
const STEP = 1 / 120;

/** Balls blown about by a fan inside a round glass drum. The drum's middle is at the origin. */
export function mixBalls(count: number, drum: number, size: number) {
  const balls: MixedBall[] = Array.from({ length: count }, (_, index) => {
    const angle = index * 2.4;
    const out = Math.sqrt((index + 0.5) / count) * drum * 0.62;
    return { at: new Vector3(Math.sin(angle) * out, -drum * 0.55 + (index % 3) * size * 1.2, Math.cos(angle) * out), speed: new Vector3() };
  });
  const between2 = new Vector3();

  function hitWall({ at, speed }: MixedBall): number {
    const far = at.length();
    if (far <= drum - size) return 0;
    at.multiplyScalar((drum - size) / far);
    const into = speed.dot(at) / (drum - size);
    if (into > 0) speed.addScaledVector(at, (-(1 + BOUNCE) * into) / (drum - size));
    return Math.max(0, into);
  }

  function hitEachOther(a: MixedBall, b: MixedBall): void {
    between2.subVectors(b.at, a.at);
    const far = between2.length();
    if (far >= size * 2 || far === 0) return;
    between2.divideScalar(far);
    const overlap = (size * 2 - far) / 2;
    a.at.addScaledVector(between2, -overlap);
    b.at.addScaledVector(between2, overlap);
    const closing = a.speed.dot(between2) - b.speed.dot(between2);
    if (closing <= 0) return;
    a.speed.addScaledVector(between2, (-closing * (1 + BOUNCE)) / 2);
    b.speed.addScaledVector(between2, (closing * (1 + BOUNCE)) / 2);
  }

  return {
    balls,
    /** Moves on by `time`, with the fan at `wind` from 0 to 1. Gives the hardest knock against the glass. */
    move(time: number, wind: number, isOut: (index: number) => boolean): number {
      let hardest = 0;
      const inside = balls.filter((_, index) => !isOut(index));
      for (let left = time; left > 1e-6; left -= STEP) {
        const step = Math.min(STEP, left);
        for (const ball of inside) {
          const { at, speed } = ball;
          speed.y -= 9 * step;
          // The jet blows up the middle, strongest near the bottom, and gusts sideways.
          const jet = Math.max(0, 1 - Math.hypot(at.x, at.z) / (drum * 0.75)) * (1.25 - at.y / drum);
          speed.y += jet * wind * 34 * step;
          speed.x += between(-24, 24) * wind * step * (0.3 + jet);
          speed.z += between(-24, 24) * wind * step * (0.3 + jet);
          speed.multiplyScalar(1 - 0.5 * step);
          at.addScaledVector(speed, step);
          hardest = Math.max(hardest, hitWall(ball));
        }
        inside.forEach((a, index) => {
          for (const b of inside.slice(index + 1)) hitEachOther(a, b);
        });
      }
      return hardest;
    },
  };
}
