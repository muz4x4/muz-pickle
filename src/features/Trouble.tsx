import { Icon, Pickle } from '../ui';
import { useLists, useServices } from './hooks';

/** Nothing can be changed or saved here, so that the lists are never saved over. */
export function UnreadableScreen({ isNewer }: { isNewer: boolean }) {
  return (
    <main className="welcome" role="alert">
      <Pickle />
      <h2>{isNewer ? 'Your lists need a newer Pickle' : 'Your lists can’t be read'}</h2>
      <p>{isNewer ? 'Close Pickle and open it again with the internet on, so that it can update.' : 'Nothing has been changed or saved over. Close Pickle and open it again.'}</p>
      <button className="main" onClick={() => location.reload()}><Icon name="again" /> Try again</button>
    </main>
  );
}

const MESSAGES = {
  'not-saved': 'Your last change is not saved, because this browser refused it. Make a backup before you close Pickle.',
  'changed-elsewhere': 'Pickle is open in another window, which saved first. Your last change here was not kept.',
};

export function TroubleBar() {
  const { lists } = useServices();
  const { trouble } = useLists();
  if (trouble !== 'not-saved' && trouble !== 'changed-elsewhere') return null;
  return <p className="trouble" role="alert">{MESSAGES[trouble]} <button onClick={lists.dismissTrouble}><Icon name="tick" /> OK</button></p>;
}
