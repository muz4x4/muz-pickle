import { useState } from 'react';
import { Dialog, Icon } from '../ui';
import { useBackupStatus, useServices, useStore } from './hooks';
import { describeScreen } from './describeScreen';
import type { SheetName } from './App';

const RESULTS = { checking: 'Checking…', found: '', newest: 'This is the newest version', failed: 'Couldn’t check. Are you online?' };

interface Props {
  isDemo: boolean;
  onOpen(sheet: SheetName): void;
  onDemo(): void;
  onClose(): void;
}

export function SettingsSheet({ isDemo, onOpen, onDemo, onClose }: Props) {
  const { settings, setSettings, updates } = useServices();
  const { isMuted } = useStore(settings);
  const update = useStore(updates.state);
  const { status } = useBackupStatus();
  const [result, setResult] = useState<keyof typeof RESULTS>('found');
  const [screen] = useState(describeScreen);
  const check = () => {
    setResult('checking');
    void updates.check().then(setResult);
  };
  return (
    <Dialog title="Settings" onClose={onClose}>
      <div className="menu">
        {!isDemo && <button onClick={() => onOpen('backup')}><Icon name="backup" /> Backup and restore <i className={`light ${status}`} /></button>}
        <button onClick={() => setSettings({ isMuted: !isMuted })}><Icon name={isMuted ? 'soundOff' : 'soundOn'} /> {isMuted ? 'Sound is off' : 'Sound is on'}</button>
        {!isDemo && <button onClick={() => onOpen('setup')}><Icon name="setup" /> Setup guide</button>}
        {!isDemo && <button onClick={onDemo}><Icon name="demo" /> Open the demo</button>}
        <button onClick={() => onOpen('help')}><Icon name="help" /> Help</button>
        <button onClick={() => (update.stage === 'ready' ? updates.switchNow() : check())}>
          <Icon name="update" />
          <span>{update.stage === 'ready' ? 'Update now' : update.stage === 'downloading' ? 'Getting the update…' : 'Check for an update'}<small>{RESULTS[result] || `Version ${updates.version}`}</small></span>
        </button>
      </div>
      {screen && <p className="soft"><small>{screen}</small></p>}
    </Dialog>
  );
}
