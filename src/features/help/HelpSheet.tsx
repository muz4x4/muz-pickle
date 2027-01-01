import { useEffect, useState } from 'react';
import { Dialog, Icon, type IconName } from '../../ui';

const SECTIONS = ['What it does', 'Lists', 'Pickers', 'Your data', 'Credits'] as const;
type Section = (typeof SECTIONS)[number];

const PICTURES: Record<Section, IconName> = { 'What it does': 'help', Lists: 'jar', Pickers: 'dice', 'Your data': 'backup', Credits: 'heart' };

const TEXT: Record<Exclude<Section, 'Credits'>, readonly string[]> = {
  'What it does': [
    'Put things to do in a list. Pickle picks one for you, with a bit of a show.',
    'Do it, tap Done, and pick again.',
    'Every item left has the same chance. The choice is made fairly first, and then the show plays it out.',
    'It works without the internet once it has opened fully.',
    'New versions arrive by themselves. Pickle switches when you haven’t touched it for 10 seconds, or when you next open it. It waits while something is half done or can still be undone. To switch sooner, tap Update on the main screen.',
  ],
  Lists: [
    'Paste several lines to add them all at once. Tap an item to change it.',
    'The pencil changes a list’s name, picture and colour, and whether finished items are ticked off or taken away.',
    'The arrows undo and redo. The steps last until you close Pickle.',
  ],
  Pickers: [
    'Change picker chooses how a list picks. Surprise me uses a different one each time.',
    'For the animal race, choose one kind of animal or a mix. The numbers match your list.',
    'The dice add up to the number beside the winner. There is one die for every six things left to do, and a total that is too big is rolled again.',
    'Tap the big button, then shake or tap to start. To shake, tap Turn on shake to start, then Allow. An iPhone asks again each time you open Pickle. On a computer, the button starts the show straight away.',
    'Birds leave the tree only while you shake it: many at first, then fewer. Each shake draws one straw, and the short one can come at any time. Bowling, dice, the pool table and the champagne tower wait for a shake before each round.',
    'For all of these, choose Every time to keep shaking, or Only once to sit back and watch.',
    'No sound? Turn off silent mode on an iPhone or iPad, turn the volume up, and check the speaker button.',
  ],
  'Your data': [
    'Your lists are kept on this device only. Nothing is sent anywhere, and nobody else can see them.',
    'Clearing the browser’s data, removing the app or losing the device loses your lists, unless you have a backup.',
    'To back up, tap the gear, then Backup. Save the file somewhere safe, such as iCloud Drive. To move to another device, restore the file there.',
    'The light is green when nothing has changed since your last backup, yellow when something has, and red after three days. Then the main screen shows a wide red bar until you back up.',
    'If the file didn’t save, just back up again.',
    'The demo is separate. It never touches your lists and is never backed up.',
  ],
};

/** Other people's work in the app, each under its own terms. */
const CREDITS = [
  'Sounds, all free for public use (CC0): Kenney, OpenGameArt and Freesound contributors, most of them collected in game-sound-effects. The bird calls and the pool table are real recordings.',
  'Room lighting, surfaces and the back yard (CC0): Poly Haven.',
  'Film of animals and birds: Pixabay and Pexels, each under its own free licence. The galah and cockatoo are a filmed corella, recoloured. The flying kookaburra and magpie are a filmed kingfisher, recoloured, with the real bird’s head and tail. The lorikeet’s belly is recoloured in flight.',
  'Animal photos: their photographers, listed below (CC BY 2.0).',
  'Software (MIT licence): React, three.js and cannon-es. idb is under the ISC licence.',
] as const;

export function HelpSheet({ onTerms, onClose }: { onTerms(): void; onClose(): void }) {
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  return (
    <Dialog title="Help" onClose={onClose}>
      <nav id="help-menu" className="row wrap">{SECTIONS.map((section) => <button key={section} className="plain" onClick={() => goTo(section)}><Icon name={PICTURES[section]} /> {section}</button>)}</nav>
      {SECTIONS.map((section) => (
        <section key={section} id={section} className="help">
          <h3>{section}</h3>
          <ul>{(section === 'Credits' ? CREDITS : TEXT[section]).map((line) => <li key={line}>{line}</li>)}</ul>
        </section>
      ))}
      <p>© 2026 Muz. Free to use at your own risk.</p>
      <TextFile name="photo-credits.txt" title="Animal photos" />
      <TextFile name="licences.txt" title="Software licences" />
      <button className="plain wide" onClick={onTerms}><Icon name="page" /> Terms of use</button>
      <div className="help-ways">
        <button className="plain" onClick={() => goTo('help-menu')}><Icon name="menu" /> Menu</button>
        <button className="plain" onClick={(event) => event.currentTarget.closest('dialog')?.scrollTo({ top: 0, behavior: 'smooth' })}><Icon name="top" /> Top</button>
      </div>
    </Dialog>
  );
}

/** A long list that is fetched only when it is opened. */
function TextFile({ name, title }: { name: string; title: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState('Getting the list…');
  useEffect(() => {
    if (isOpen) fetch(`${import.meta.env.BASE_URL}${name}`).then((response) => response.text()).then(setText, () => setText('It could not be loaded.'));
  }, [isOpen, name]);
  return <details onToggle={(event) => setIsOpen(event.currentTarget.open)}><summary>{title}</summary><pre>{text}</pre></details>;
}
