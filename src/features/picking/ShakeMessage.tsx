import { useEffect, useEffectEvent } from 'react';
import { PICKERS, type PickerId } from '../../domain';
import type { Space } from '../../shows';
import { Icon } from '../../ui';
import { useServices, useStore } from '../hooks';
import { ShakeToStart } from '../lists/ShakeToStart';
import type { Asking } from './turns';

interface Props {
  picker: PickerId;
  asking: NonNullable<Asking>;
  space: Space;
  onGo(isTap: boolean): void;
}

/** Holds a show until the phone is shaken, or the button tapped, and then gets out of the way. */
export function ShakeMessage({ picker, asking, space: { left, right, top, bottom }, onGo }: Props) {
  const { shaking, settings, setSettings } = useServices();
  const { shakesOnce } = useStore(settings);
  const isReady = useStore(shaking.state) === 'ready';
  const { start, again }: { start: string; again?: string } = PICKERS[picker];
  const go = useEffectEvent(onGo);
  useEffect(() => shaking.onShake(() => go(false)), [shaking]);
  const choose = (once: boolean) => {
    setSettings({ shakesOnce: once });
    if (once && asking === 'again') onGo(true);
  };
  return (
    <div className="stage-ask" role="status" style={{ left, right, top, bottom }}>
      <div>
        {isReady && <strong><Icon name="shake" /> {asking === 'start' ? 'Shake to start!' : 'Shake again!'}</strong>}
        <button className="main" onClick={() => onGo(true)}><Icon name="play" /> {asking === 'again' && again ? again : start}</button>
        {!isReady && <ShakeToStart />}
        {again && (
          <div className="how">
            <button className="plain" aria-pressed={!shakesOnce} onClick={() => choose(false)}>Every time</button>
            <button className="plain" aria-pressed={shakesOnce} onClick={() => choose(true)}>Only once</button>
          </div>
        )}
      </div>
    </div>
  );
}
