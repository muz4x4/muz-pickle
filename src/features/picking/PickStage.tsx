import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { PICKERS } from '../../domain';
import { loadShow, loadSounds, loadStageCanvas, stopSounds, type Show } from '../../shows';
import { useServices, useStore } from '../hooks';
import { appleDevice, thisDevice } from '../setup/install';
import { layOutKey } from './keyLayout';
import type { Pick } from './pick';
import { ShakeMessage } from './ShakeMessage';
import { Icon } from '../../ui';

interface Props {
  pick: Pick;
  /** The show is over, was skipped, or couldn't be shown. */
  onEnd(couldNotShow?: boolean): void;
  onLeave(): void;
}

export function PickStage({ pick, onEnd, onLeave }: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState(() => layOutKey(pick.items.length, innerWidth, innerHeight));
  const space = useRef(layout.space);
  const [isReady, setIsReady] = useState(false);
  const { settings, setSettings, shaking } = useServices();
  const [asking, setAsking] = useState<'start' | 'again' | null>(null);
  const goOn = useRef(() => {});
  const { isMuted, knowsSilentMode } = useStore(settings);
  // An app can't tell that a phone is on silent, so the first show says where to look.
  const [silentDevice] = useState(() => (knowsSilentMode ? null : appleDevice(thisDevice())));
  const end = useEffectEvent(onEnd);

  useEffect(() => setSettings({ knowsSilentMode: true }), [setSettings]);
  useLayoutEffect(() => {
    if (!holder.current) return;
    const watcher = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const next = layOutKey(pick.items.length, entry.contentRect.width, entry.contentRect.height);
      space.current = next.space;
      setLayout(next);
    });
    watcher.observe(holder.current);
    return () => watcher.disconnect();
  }, [pick]);
  useEffect(() => {
    let isOver = false;
    let show: Show | undefined;
    let frame = 0;

    void loadSounds(['cheering']); // for the winner, straight after the show
    async function play(): Promise<void> {
      const [makeShow, canvas] = await Promise.all([loadShow[pick.picker](), loadStageCanvas()]);
      if (isOver) return; // skipped already, so don't hold up the winner by building it
      const made = await makeShow(pick.items, pick.chosen, { racers: pick.racers });
      if (isOver || !holder.current) return made.close(); // left while it was loading
      const place = holder.current;
      show = made;
      show.draw(0, 0, space.current);
      place.prepend(canvas);
      setIsReady(true);
      let isHeld = false;
      const hold = (until: 'start' | 'again') => { isHeld = true; setAsking(until); };
      goOn.current = () => { isHeld = false; setAsking(null); };
      // A computer can't be shaken, so nothing is asked there.
      const canShake = () => shaking.state.get() !== 'unavailable';
      if (canShake() && !pick.isShaken) hold('start');
      let round = 0;
      let time = 0;
      let last: number | undefined;
      const next = (now: number) => {
        // Away from the app, the show waits.
        const step = Math.min(0.1, (now - (last ?? now)) / 1000);
        last = now;
        if (!isHeld) time += step; // whatever is still falling lands while the show is held
        made.draw(time, step, space.current);
        if (time >= (made.rounds?.[round] ?? Infinity)) {
          round++;
          if (canShake() && !settings.get().shakesOnce) hold('again');
        }
        if (time > made.seconds) end();
        else frame = requestAnimationFrame(next);
      };
      frame = requestAnimationFrame(next);
    }

    play().catch(() => !isOver && end(true));
    return () => {
      isOver = true;
      cancelAnimationFrame(frame);
      stopSounds();
      show?.close();
    };
  }, [pick, settings, shaking]);

  return (
    <div ref={holder} className="stage" data-is-busy>
      <h2>{PICKERS[pick.picker].name}</h2>
      <ol className="key" style={{ width: layout.wide, gridTemplate: `repeat(${layout.rows}, ${layout.row}px) / repeat(${layout.columns}, 1fr)`, fontSize: layout.row * 0.64 }}>
        {pick.items.map(({ number, text, colour }) => <li key={number}><b style={{ background: colour }}>{number}</b><span>{text}</span></li>)}
      </ol>
      {!isReady && <p className="stage-wait" role="status">Getting it ready…</p>}
      <button className="icon stage-mute" aria-label={isMuted ? 'Turn sound on' : 'Turn sound off'} onClick={() => setSettings({ isMuted: !isMuted })}><Icon name={isMuted ? 'soundOff' : 'soundOn'} /></button>
      {asking && <ShakeMessage picker={pick.picker} asking={asking} space={layout.space} onGo={() => goOn.current()} />}
      {silentDevice && !isMuted && !asking && <p className="stage-hint">No sound? Turn off silent mode on your {silentDevice}.</p>}
      <button className="plain stage-back" onClick={onLeave}><Icon name="back" /> Back</button>
      <button className="plain stage-skip" onClick={() => onEnd()}><Icon name="skip" /> Skip</button>
    </div>
  );
}
