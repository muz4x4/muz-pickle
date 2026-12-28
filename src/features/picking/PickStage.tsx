import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { PICKERS } from '../../domain';
import { loadShow, loadSounds, loadStageCanvas, stopSounds, type Show, type Space } from '../../shows';
import { useServices, useStore } from '../hooks';
import { appleDevice, thisDevice } from '../setup/install';
import type { Pick } from './pick';
import { Icon } from '../../ui';

/** What the key and the buttons leave free: beside them on a wide screen, below them on a tall one. */
function freeSpace({ clientWidth: width, clientHeight: height }: HTMLElement): Space {
  return width >= height ? { width, height, left: width * 0.24, right: 0, top: 10, bottom: 10 } : { width, height, left: 0, right: 0, top: 172, bottom: 70 };
}

interface Props {
  pick: Pick;
  /** The show is over, was skipped, or couldn't be shown. */
  onEnd(couldNotShow?: boolean): void;
  onLeave(): void;
}

export function PickStage({ pick, onEnd, onLeave }: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const [isReady, setIsReady] = useState(false);
  const { settings, setSettings } = useServices();
  const { isMuted, knowsSilentMode } = useStore(settings);
  // An app can't tell that a phone is on silent, so the first show says where to look.
  const [silentDevice] = useState(() => (knowsSilentMode ? null : appleDevice(thisDevice())));
  const end = useEffectEvent(onEnd);

  useEffect(() => setSettings({ knowsSilentMode: true }), [setSettings]);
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
      show.draw(0, 0, freeSpace(place));
      place.prepend(canvas);
      setIsReady(true);
      let time = 0;
      let last: number | undefined;
      const next = (now: number) => {
        // Away from the app, the show waits.
        const step = Math.min(0.1, (now - (last ?? now)) / 1000);
        last = now;
        time += step;
        made.draw(time, step, freeSpace(place));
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
  }, [pick]);

  return (
    <div ref={holder} className="stage">
      <h2>{PICKERS[pick.picker].name}</h2>
      <ol className="key">
        {pick.items.map(({ number, text, colour }) => <li key={number}><b style={{ background: colour }}>{number}</b><span>{text}</span></li>)}
      </ol>
      {!isReady && <p className="stage-wait" role="status">Getting it ready…</p>}
      <button className="icon stage-mute" aria-label={isMuted ? 'Turn sound on' : 'Turn sound off'} onClick={() => setSettings({ isMuted: !isMuted })}><Icon name={isMuted ? 'soundOff' : 'soundOn'} /></button>
      {silentDevice && !isMuted && <p className="stage-hint">No sound? Turn off silent mode on your {silentDevice}.</p>}
      <button className="plain stage-back" onClick={onLeave}><Icon name="back" /> Back</button>
      <button className="plain stage-skip" onClick={() => onEnd()}><Icon name="skip" /> Skip</button>
    </div>
  );
}
