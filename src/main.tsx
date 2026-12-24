import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

// The production service worker keeps the application shell available offline.
// It is intentionally not registered in development/AI Studio preview sessions.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error: unknown) => {
      console.warn('The Monotheist Library offline shell could not be registered.', error);
    });
  });
}
