import { useEffect } from 'react';
import { cheer } from '../../shows';
import { Icon, Pickle, type IconName } from '../../ui';
import { Confetti } from './Confetti';

export interface WinnerAction {
  label: string;
  icon: IconName;
  run(): void;
}

interface Props {
  above: string;
  title: string;
  note?: string;
  actions: readonly WinnerAction[];
}

export function Winner({ above, title, note, actions }: Props) {
  useEffect(cheer, []);
  return (
    <div className="winner" data-is-busy role="alert">
      <Pickle className="dancing" />
      <p>{above}</p>
      <h2>{title}</h2>
      {note && <p>{note}</p>}
      <div>{actions.map(({ label, icon, run }) => <button key={label} onClick={run}><Icon name={icon} /> {label}</button>)}</div>
      <Confetti />
    </div>
  );
}
