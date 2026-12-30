import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';

interface Props {
  title: string;
  closeLabel?: string;
  /** Holds work that closing the app would lose, so an update waits for it. */
  isBusy?: boolean;
  onClose(): void;
  children: ReactNode;
}

/** A pop-up with a title and a way out. */
export function Dialog({ title, closeLabel = 'Close', isBusy, onClose, children }: Props) {
  const element = useRef<HTMLDialogElement>(null);
  useEffect(() => element.current?.showModal(), []);
  return (
    <dialog ref={element} className="sheet" data-is-busy={isBusy || undefined} aria-label={title} onClose={onClose}>
      <header className="sheet-bar">
        <h2>{title}</h2>
        <button className="plain" onClick={onClose}><Icon name="cross" /> {closeLabel}</button>
      </header>
      {children}
    </dialog>
  );
}
