import type { ReactNode } from 'react';

/** Small painted settings, 200 by 250, to go behind a jar. The jar hides the middle, so what matters is near the edges and the top. */
const SCENES = {
  kitchen: (
    <>
      <path fill="#cfe3dc" d="M0 0h200v250H0z" />
      <path d="M0 105h200M0 135h200M0 165h200M0 195h200M25 105v30M75 105v30M125 105v30M175 105v30M0 135v30M50 135v30M100 135v30M150 135v30M25 165v30M75 165v30M125 165v30M175 165v30" stroke="#fff" strokeWidth="3" />
      <path fill="#8ecbe8" d="M58 8h84v78H58z" /><path fill="#6fa257" d="M58 66q22-22 42-6 20-18 42 0v26H58z" /><path d="M58 8h84v78H58zM100 8v78" fill="none" stroke="#fff" strokeWidth="6" />
      <path fill="#d9694a" d="M50 2h40q-6 34-32 44H50zM150 2h-40q6 34 32 44h8z" />
      <path d="M0 14h42M14 14v16M32 14v12" stroke="#59645f" strokeWidth="4" /><circle cx="14" cy="46" r="16" fill="#39423e" /><path fill="#c98a4b" d="M27 26h10v36H27z" />
      <path d="M158 14h42M176 14v16" stroke="#59645f" strokeWidth="4" /><path fill="#b9c2bd" d="M168 30h16v8l-3 34h-10l-3-34z" />
      <path fill="#b98252" d="M0 214h200v36H0z" />
    </>
  ),
  laundry: (
    <>
      <path fill="#d5dcec" d="M0 0h200v250H0z" /><path d="M20 0v214M40 0v214M60 0v214M80 0v214M100 0v214M120 0v214M140 0v214M160 0v214M180 0v214" stroke="#c0c9de" strokeWidth="2" />
      <path d="M0 24q100 22 200 0" stroke="#7b6a58" strokeWidth="3" fill="none" />
      <path fill="#f4705d" d="M8 27l22 4-2 50-24-3z" /><path fill="#fff" d="M52 34l36 2v44H52z" /><path fill="#f2bd2c" d="M108 36l32-2 2 40h-34z" /><path fill="#62b6f2" d="M164 30l26-4 6 48-28 5z" />
      <path fill="#fff" d="M136 128h64v92h-64z" /><circle cx="176" cy="176" r="24" fill="#9fb6c9" /><circle cx="176" cy="176" r="17" fill="#5d7c96" /><path d="M144 138h12M188 138h6" stroke="#8b97a8" strokeWidth="5" />
      <path d="M22 100l-8 116" stroke="#b07a45" strokeWidth="6" /><path fill="#e8c25a" d="M2 196h26l4 26H-4z" />
      <path fill="#9aa7bd" d="M0 218h200v32H0z" />
    </>
  ),
  garden: (
    <>
      <path fill="#9ed4ee" d="M0 0h200v250H0z" /><circle cx="166" cy="30" r="17" fill="#ffe58a" />
      <path fill="#7fae63" d="M0 116q50-34 100-14t100-10v158H0z" />
      <path d="M44 40v150M8 46l74-12M12 32l64 28" stroke="#8d979b" strokeWidth="4" /><path fill="#fff" d="M12 46l16-3v26l-16 3z" /><path fill="#f4705d" d="M56 40l18-3v24l-18 3z" />
      <path d="M150 120q8-40 4-70" stroke="#7a5a3c" strokeWidth="9" fill="none" /><path fill="#3f7d45" d="M154 50q-46-14-50 18 28-20 50-18 34-20 46 12-22-14-46-12-4-36 26-40-10 18-26 40-20-32-42-20 26 0 42 20z" />
      <path d="M0 134h200M12 116v44M36 116v44M132 116v44M156 116v44M180 116v44" stroke="#f3efe2" strokeWidth="6" />
      <path fill="#5c9447" d="M0 190q100-20 200 0v60H0z" /><circle cx="14" cy="206" r="5" fill="#f58a3c" /><circle cx="186" cy="204" r="5" fill="#ea74a4" /><circle cx="172" cy="214" r="4" fill="#fff" />
    </>
  ),
  house: (
    <>
      <path fill="#a6d8f0" d="M0 0h200v250H0z" />
      <path fill="#a9b4b8" d="M100 4l94 58H6z" /><path d="M40 42h120M22 54h156M60 30h80" stroke="#8f9b9f" strokeWidth="2" />
      <path fill="#f6f2e4" d="M18 62h164v82H18z" /><path fill="#4d7f73" d="M84 72h32v72H84z" /><path fill="#8ecbe8" d="M32 78h34v38H32zM134 78h34v38h-34z" />
      <path d="M18 62v82M58 62v82M142 62v82M182 62v82" stroke="#fff" strokeWidth="6" /><path d="M18 118h40M142 118h40M26 118v26M34 118v26M42 118v26M50 118v26M150 118v26M158 118v26M166 118v26M174 118v26" stroke="#fff" strokeWidth="3" />
      <path fill="#8c7356" d="M18 144h164v8H18z" /><path d="M26 152v66M174 152v66" stroke="#7a6248" strokeWidth="7" />
      <path fill="#d8c7a4" d="M64 152h72l22 70H42z" /><path d="M61 164h78M57 178h86M52 192h96M47 206h106" stroke="#a8946d" strokeWidth="4" />
      <path fill="#6fa257" d="M0 216h200v34H0z" /><path fill="#3f7d45" d="M0 216q4-46 22-40 14 14 8 40zM200 216q-4-46-22-40-14 14-8 40z" />
    </>
  ),
  shed: (
    <>
      <path fill="#8d9a94" d="M0 0h200v250H0z" /><path d="M12 0v214M36 0v214M60 0v214M84 0v214M108 0v214M132 0v214M156 0v214M180 0v214" stroke="#7a8781" strokeWidth="6" />
      <path fill="#c99a62" d="M8 14h184v84H8z" />
      <path d="M30 28v40M30 28h-12M30 28h12" stroke="#4b5350" strokeWidth="8" /><path d="M30 46v40" stroke="#b5533a" strokeWidth="7" />
      <path fill="#dfe5e2" d="M58 26l52 10-52 20z" /><path fill="#b5533a" d="M46 24h14v34H46z" />
      <path d="M134 30v52" stroke="#dfe5e2" strokeWidth="7" /><circle cx="134" cy="32" r="9" fill="none" stroke="#dfe5e2" strokeWidth="6" /><path d="M170 26v32" stroke="#dfe5e2" strokeWidth="5" /><path d="M170 56v30" stroke="#f2bd2c" strokeWidth="11" />
      <path fill="#d9482b" d="M0 168h40v46H0z" /><path d="M0 184h40M14 176h12M14 194h12" stroke="#8c2a17" strokeWidth="3" /><circle cx="180" cy="188" r="26" fill="#2c3330" /><circle cx="180" cy="188" r="11" fill="#aeb8b3" />
      <path fill="#8a6240" d="M0 214h200v36H0z" />
    </>
  ),
  desk: (
    <>
      <path fill="#3d5a6c" d="M0 0h200v250H0z" />
      <path fill="#7a5537" d="M0 74h200v9H0z" />
      <path fill="#f4705d" d="M8 22h14v52H8z" /><path fill="#f2bd2c" d="M24 14h12v60H24z" /><path fill="#4fcaa6" d="M38 28h15v46H38z" /><path fill="#f3efe2" d="M55 18h11v56H55z" /><path fill="#b096f0" d="M150 24h13v50h-13z" /><path fill="#62b6f2" d="M165 16h14v58h-14z" /><path fill="#ea74a4" d="M181 30h12v44h-12z" />
      <circle cx="108" cy="44" r="24" fill="#f3efe2" /><path d="M108 44V28M108 44l11 7" stroke="#14211b" strokeWidth="4" strokeLinecap="round" />
      <path fill="#ffe9a8" opacity=".35" d="M22 128l52 90H-24z" /><path fill="#f2bd2c" d="M6 104h32l8 26H-2z" /><path d="M22 130v84" stroke="#c9d2d0" strokeWidth="5" />
      <path fill="#fff" d="M166 168h26v46h-26z" /><path d="M172 170l-6-34M180 170v-38M187 170l7-32" stroke="#f58a3c" strokeWidth="5" />
      <path fill="#a26f44" d="M0 214h200v36H0z" />
    </>
  ),
  pantry: (
    <>
      <path fill="#5d7a69" d="M0 0h200v250H0z" /><path d="M25 0v214M50 0v214M75 0v214M100 0v214M125 0v214M150 0v214M175 0v214" stroke="#4f6a5b" strokeWidth="3" />
      <path fill="#7d5a3b" d="M0 214h200v36H0z" />
    </>
  ),
} as const satisfies Record<string, ReactNode>;

export function Scenery({ scene }: { scene: keyof typeof SCENES }) {
  return <svg className="scenery" viewBox="0 0 200 250" preserveAspectRatio="xMidYMax slice" aria-hidden="true">{SCENES[scene]}</svg>;
}
