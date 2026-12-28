import { playSound } from '../../shows';
import { Icon } from '../../ui';
import { useServices } from '../hooks';

const SILENT_MODE = {
  iPhone: ['If the small switch on the left side shows orange, flick it across.', 'No switch? Open Settings, then Sounds & Haptics, and turn Silent Mode off.'],
  iPad: ['Swipe down from the top right corner. If Silent Mode is on, tap it to turn it off.'],
};

/** A phone on silent plays nothing, and an app can't tell, so only the person can say that they heard it. */
export function TestSound({ device }: { device: keyof typeof SILENT_MODE }) {
  const { setSettings } = useServices();
  const test = () => {
    setSettings({ isMuted: false });
    void playSound('applause');
  };
  return (
    <>
      <p>Pickle is silent while your {device} is on silent.</p>
      <ol>{[...SILENT_MODE[device], 'Turn the volume up, then test it.'].map((step) => <li key={step}>{step}</li>)}</ol>
      <div className="row">
        <button className="main" onClick={test}><Icon name="soundOn" /> Test the sound</button>
        <button className="plain" onClick={() => setSettings({ knowsSilentMode: true })}><Icon name="tick" /> I heard it</button>
      </div>
    </>
  );
}
