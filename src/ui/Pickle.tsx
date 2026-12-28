/** The app's own pickle, as on its icon. */
export function Pickle({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 140" aria-hidden="true">
      <defs>
        <linearGradient id="pickle-skin" x1="0" x2="1"><stop offset="0" stopColor="#97cb3f" /><stop offset=".55" stopColor="#74ab2c" /><stop offset="1" stopColor="#4d7f1d" /></linearGradient>
      </defs>
      <g fill="none" stroke="#3f6d1c" strokeWidth="7" strokeLinecap="round"><path d="M31 78Q12 70 8 48M89 74q17-10 20-30M48 122v14M71 122v14" /></g>
      <path d="M60 5c10-1 17 4 22 13 7 11 11 27 10 45-1 33-8 63-32 63S28 97 28 64c0-18 2-32 9-44C43 10 50 6 60 5Z" fill="url(#pickle-skin)" />
      <g fill="#bfe07a" opacity=".85"><circle cx="45" cy="26" r="4" /><circle cx="66" cy="17" r="3" /><circle cx="38" cy="88" r="4" /><circle cx="56" cy="108" r="4" /><circle cx="75" cy="97" r="3" /><circle cx="80" cy="34" r="3" /></g>
      <circle cx="47" cy="50" r="10" fill="#fff" /><circle cx="72" cy="50" r="10" fill="#fff" /><circle cx="49" cy="51" r="5" fill="#14211b" /><circle cx="70" cy="51" r="5" fill="#14211b" />
      <path d="M43 67q17 20 33 0Z" fill="#14211b" /><path d="M52 75q8 4 15 0-7-6-15 0Z" fill="#f0604d" />
    </svg>
  );
}
