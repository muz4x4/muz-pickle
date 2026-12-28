import { useEffect, useRef } from 'react';
import { COLOURS } from '../../domain';

const PIECES = 160;
const SECONDS = 6;

/** Two party poppers, one from each side. */
export function Confetti() {
  const element = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = element.current;
    const pen = canvas?.getContext('2d');
    if (!canvas || !pen || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const width = (canvas.width = canvas.clientWidth);
    const height = (canvas.height = canvas.clientHeight);
    const colours = ['#ffffff', '#14211b', ...Object.values(COLOURS)];
    const pieces = Array.from({ length: PIECES }, (_, index) => {
      const side = index % 2;
      return {
        x: side * width, y: height * 0.75, turn: Math.random() * 6, colour: colours[index % colours.length] ?? '#ffffff',
        vx: (side ? -1 : 1) * Math.random() * width * 0.65, vy: -height * (0.45 + Math.random() * 0.8),
      };
    });
    let frame = 0;
    let last = performance.now();
    const start = last;
    const next = (now: number) => {
      const step = Math.min(0.1, (now - last) / 1000);
      const time = (now - start) / 1000;
      last = now;
      pen.clearRect(0, 0, width, height);
      for (const piece of pieces) {
        piece.vy += height * 0.65 * step;
        piece.vx *= 1 - 0.6 * step;
        piece.x += piece.vx * step;
        piece.y += piece.vy * step;
        pen.save();
        pen.translate(piece.x, piece.y);
        pen.rotate(piece.turn + time * 5);
        pen.scale(1, Math.cos(time * 9 + piece.turn));
        pen.fillStyle = piece.colour;
        pen.fillRect(-9, -5, 18, 10);
        pen.restore();
      }
      if (time < SECONDS) frame = requestAnimationFrame(next);
    };
    frame = requestAnimationFrame(next);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas ref={element} className="confetti" aria-hidden="true" />;
}
