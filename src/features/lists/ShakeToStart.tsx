import { useEffect, useEffectEvent, useState } from 'react';
import { useServices, useStore } from '../hooks';
import { Icon } from '../../ui';

/** Turns shaking on, and starts a show with each shake if there is one to start. */
export function ShakeToStart({ onShake }: { onShake?(): void }) {
  const { shaking, setSettings } = useServices();
  const state = useStore(shaking.state);
  const [wasRefused, setWasRefused] = useState(false);
  const start = useEffectEvent(() => {
    // A pop-up is in front, so the shake isn't meant for the list.
    if (!document.querySelector('dialog[open]')) onShake?.();
  });
  useEffect(() => shaking.onShake(() => start()), [shaking]);
  if (state === 'unavailable') return null;
  // Reopening would turn shaking off until the next tap, so an update waits.
  if (state === 'ready') return <p className="shake" data-is-busy><Icon name="shake" /> {onShake ? 'Or give it a good shake to start' : 'Shaking is on'}</p>;
  if (wasRefused) return <p className="soft">Shaking is off. To turn it on, close Pickle completely, open it again and tap Allow.</p>;
  const turnOn = async () => {
    const wantsShaking = await shaking.ask();
    setWasRefused(!wantsShaking);
    setSettings({ wantsShaking });
  };
  return <button className="plain wide shake" onClick={() => void turnOn()}><Icon name="shake" /><span>Turn on shake to start<small>Then tap Allow</small></span></button>;
}
