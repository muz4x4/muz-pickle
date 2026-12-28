import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './features/App';
import { startApp } from './services';
import './ui/theme.css';
import './ui/lists.css';
import './ui/stage.css';

const holder = document.getElementById('root');
if (!holder) throw new Error('The page has no #root element');
const root = createRoot(holder);

startApp(__APP_VERSION__).then(
  (services) => root.render(<StrictMode><App services={services} /></StrictMode>),
  () => root.render(
    <main className="welcome" role="alert">
      <h1>Pickle can’t start</h1>
      <p>This browser is not letting it store anything. Private browsing often does this. Nothing has been changed.</p>
    </main>,
  ),
);
