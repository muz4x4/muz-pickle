import { useId, type ReactNode } from 'react';

/** Where each pickle floats, from the bottom of the jar up, with its lean in degrees. */
const FLOATING = [
  [58, 212, -14], [98, 216, 8], [140, 210, 16], [44, 180, 12], [80, 184, -10], [120, 182, 10], [156, 178, -8],
  [60, 150, 14], [102, 152, -12], [142, 148, 12], [82, 122, 8], [124, 120, -14],
] as const;

interface Props {
  colour: string;
  /** How full of pickles it is, from 0 to 1. */
  full: number;
  /** What is written on the label. */
  children: ReactNode;
}

export function Jar({ colour, full, children }: Props) {
  const id = useId();
  return (
    <span className="jar">
      <svg viewBox="0 0 200 250" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}glass`} x1="0" x2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".5" /><stop offset=".12" stopColor="#dff3ea" stopOpacity=".16" /><stop offset=".8" stopColor="#dff3ea" stopOpacity=".1" /><stop offset="1" stopColor="#fff" stopOpacity=".38" />
          </linearGradient>
          <linearGradient id={`${id}brine`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#d8e08a" stopOpacity=".5" /><stop offset="1" stopColor="#8a9a34" stopOpacity=".7" /></linearGradient>
          <linearGradient id={`${id}pickle`} x1="0" x2="1"><stop offset="0" stopColor="#a4d24e" /><stop offset=".5" stopColor="#74ab2c" /><stop offset="1" stopColor="#456f1a" /></linearGradient>
          <linearGradient id={`${id}lid`} x1="0" x2="1"><stop offset="0" stopColor="#000" stopOpacity=".3" /><stop offset=".2" stopColor="#fff" stopOpacity=".45" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".4" /></linearGradient>
        </defs>
        <path d="M32 58h136c14 8 20 18 20 34v122c0 18-10 28-28 28H40c-18 0-28-10-28-28V92c0-16 6-26 20-34z" fill="#0c1712" opacity=".45" />
        <path d="M20 96h160v116c0 14-8 23-23 23H43c-15 0-23-9-23-23z" fill={`url(#${id}brine)`} />
        <ellipse cx="100" cy="96" rx="80" ry="7" fill="#e9efb0" opacity=".55" />
        {FLOATING.slice(0, Math.ceil(full * FLOATING.length)).map(([x, y, lean]) => (
          <g key={`${x} ${y}`} className="floating" transform={`translate(${x} ${y}) rotate(${lean})`}>
            <rect x="-13" y="-27" width="26" height="54" rx="13" fill={`url(#${id}pickle)`} />
            <g fill="#cdea8a" opacity=".8"><circle cx="-4" cy="-13" r="2" /><circle cx="5" cy="-3" r="2" /><circle cx="-5" cy="9" r="2" /><circle cx="4" cy="17" r="1.6" /></g>
          </g>
        ))}
        <path d="M32 58h136c14 8 20 18 20 34v122c0 18-10 28-28 28H40c-18 0-28-10-28-28V92c0-16 6-26 20-34z" fill={`url(#${id}glass)`} stroke="#e7f7ef" strokeOpacity=".55" strokeWidth="3" />
        <path d="M27 96q-4 50 0 112" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" opacity=".55" />
        <rect x="24" y="16" width="152" height="40" rx="9" fill={colour} />
        <path d={Array.from({ length: 13 }, (_, i) => `M${34 + i * 11} 26v26`).join('')} stroke="#000" strokeOpacity=".16" strokeWidth="3" />
        <rect x="24" y="16" width="152" height="40" rx="9" fill={`url(#${id}lid)`} />
        <ellipse cx="100" cy="17" rx="73" ry="6" fill="#fff" opacity=".35" />
      </svg>
      <span className="label">{children}</span>
    </span>
  );
}
