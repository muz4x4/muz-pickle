import { useState, type ReactNode } from 'react';
import { Dialog, Icon } from '../../ui';
import { MakeBackup } from '../backups/MakeBackup';
import { useBackup } from '../backups/useBackup';
import { useLists, useServices, useStore } from '../hooks';
import { ShakeToStart } from '../lists/ShakeToStart';
import { appleDevice, installSteps, thisDevice } from './install';
import { TestSound } from './TestSound';

const isInstalled = () => matchMedia('(display-mode: standalone)').matches || ('standalone' in navigator && navigator.standalone === true);

interface Step {
  title: string;
  body: ReactNode;
  isDone: boolean;
}

/** One step at a time, and every one can be skipped. */
export function SetupGuide({ onNewList, onDemo, onClose }: { onNewList(): void; onDemo(): void; onClose(): void }) {
  const { settings, setSettings } = useServices();
  const { knowsSilentMode, wantsShaking } = useStore(settings);
  const { lists, backup } = useLists();
  const making = useBackup();
  const apple = appleDevice(thisDevice());
  const install = installSteps(thisDevice());
  const all: Step[] = [
    {
      title: install.title,
      isDone: isInstalled(),
      body: (
        <>
          <ol>{install.steps.map((step) => <li key={step}>{step}</li>)}</ol>
          {install.isSeparate && <p>Do this first. The icon keeps its own lists, so any you make in the browser won’t be there.</p>}
        </>
      ),
    },
    ...(apple ? [
      { title: 'Turn on the sound', isDone: knowsSilentMode, body: <TestSound device={apple} /> },
      { title: 'Turn on shaking', isDone: wantsShaking, body: <><p>A good shake can start a picker. Your {apple} asks first, each time you open Pickle.</p><ShakeToStart /></> },
    ] : []),
    { title: 'Make your first list', isDone: lists.length > 0, body: <button className="main wide" onClick={onNewList}><Icon name="add" /> Make a list</button> },
    {
      title: 'Make a first backup',
      isDone: backup.lastBackupAt !== null && making.stage !== 'shared',
      body: <><p>Your lists are only on this device. A backup is a small file you keep somewhere safe.</p><MakeBackup {...making} isDisabled={lists.length === 0} /></>,
    },
  ];
  // Chosen once, so that the count starts at 1 and doesn't change as steps are done.
  const [shown] = useState(() => {
    const left = all.filter((step) => !step.isDone);
    return (left.length ? left : all).map((step) => step.title);
  });
  const steps = all.filter((step) => shown.includes(step.title));
  const [index, setIndex] = useState(0);
  const step = steps[index];
  const next = () => {
    if (index + 1 < steps.length) return setIndex(index + 1);
    setSettings({ setup: 'finished' });
    onClose();
  };
  return (
    <Dialog title={`Setup, step ${index + 1} of ${steps.length}`} closeLabel="Later" onClose={onClose}>
      <p className="soft">Everything you add stays on this device. Nothing is sent anywhere.</p>
      <h3>{step?.title} {step?.isDone && '✓'}</h3>
      {step?.isDone ? <p>Done.</p> : step?.body}
      <button className="plain wide" onClick={next}><Icon name={step?.isDone ? 'tick' : 'skip'} /> {index + 1 === steps.length ? 'Finish' : step?.isDone ? 'Next' : 'Skip this step'}</button>
      <button className="plain wide" onClick={onDemo}><Icon name="demo" /> Try the demo first</button>
    </Dialog>
  );
}
