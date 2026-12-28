import { Icon, Pickle } from '../../ui';
import { Restore } from '../backups/Restore';
import { useServices } from '../hooks';

interface Props {
  onDemo(): void;
  onSetup(): void;
}

/** What a new person sees first: try it, set it up, or bring lists back. */
export function Welcome({ onDemo, onSetup }: Props) {
  const { setSettings } = useServices();
  return (
    <section className="welcome">
      <Pickle />
      <h2>Can’t decide? Pickle picks.</h2>
      <p className="soft">Make a list of things to do, then let a race, a tree full of birds or a snow globe choose the next one.</p>
      <button className="main" onClick={onDemo}><Icon name="demo" /> Try the demo</button>
      <button className="plain" onClick={() => { setSettings({ setup: 'started' }); onSetup(); }}><Icon name="jar" /> Set up my lists</button>
      <p className="soft">Your lists stay on this device. Nothing is sent anywhere. You can come back here from the demo at any time.</p>
      <Restore onDone={() => setSettings({ setup: 'finished' })} />
    </section>
  );
}
