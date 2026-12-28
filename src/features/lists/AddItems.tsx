import { useState } from 'react';
import { Icon } from '../../ui';

export function AddItems({ onAdd }: { onAdd(text: string): void }) {
  const [text, setText] = useState('');
  return (
    <form className="add" onSubmit={(event) => { event.preventDefault(); if (text.trim()) onAdd(text); setText(''); }}>
      <input
        className="field"
        aria-label="Add something to do"
        placeholder="Add something to do"
        autoComplete="off"
        enterKeyHint="enter"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onPaste={(event) => {
          // A text box would run pasted lines together, so they are added straight away.
          const pasted = event.clipboardData.getData('text').trim();
          if (!pasted.includes('\n')) return;
          event.preventDefault();
          onAdd(pasted);
        }}
      />
      <button className="main"><Icon name="add" /> Add</button>
    </form>
  );
}
