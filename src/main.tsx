import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Programmatic Service Worker registration & development cleanup
if ('serviceWorker' in navigator) {
  if ((import.meta as any).env.PROD) {
    // Only register service worker in production builds
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js')
        .then((reg) => {
          console.log('PWA Service Worker registered successfully: ', reg.scope);
        })
        .catch((err) => {
          console.error('PWA Service Worker registration failed: ', err);
        });
    });
  } else {
    // In development mode, actively clear any registered service workers to solve cached bundle conflicts
    navigator.serviceWorker.getRegistrations()
      .then((registrations) => {
        for (const registration of registrations) {
          registration.unregister()
            .then((success) => {
              if (success) {
                console.log('[Dev Mode] Cleared active service worker to prevent cached package collisions.');
              }
            });
        }
      })
      .catch((err) => {
        console.warn('Failed to get service worker registrations:', err);
      });
  }
}

