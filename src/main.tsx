import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './features/App';
import { startApp, switchBeforeStart } from './services';
import './ui/theme.css';
import './ui/lists.css';
import './ui/stage.css';

const holder = document.getElementById('root');
if (!holder) throw new Error('The page has no #root element');
const root = createRoot(holder);

async function open(): Promise<void> {
  if (await switchBeforeStart()) return;
  try {
    const services = await startApp(__APP_VERSION__);
    root.render(<StrictMode><App services={services} /></StrictMode>);
  } catch {
    root.render(
      <main className="welcome" role="alert">
        <h1>Pickle can’t start</h1>
        <p>This browser is not letting it store anything. Private browsing often does this. Nothing has been changed.</p>
      </main>,
    );
  }
}

void open();
