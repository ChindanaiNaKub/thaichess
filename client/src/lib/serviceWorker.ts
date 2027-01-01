export function registerServiceWorker(): void {
  if (!import.meta.env.PROD) return;
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  if (navigator.webdriver) return;

  const container = navigator.serviceWorker;
  const hadController = Boolean(container.controller);
  const RELOAD_KEY = 'thaichess:sw-reload-attempted';

  const activateWaiting = (registration: ServiceWorkerRegistration) => {
    registration.waiting?.postMessage('SKIP_WAITING');
  };

  const start = () => {
    void container.register('/sw.js', { updateViaCache: 'none' }).then((registration) => {
      activateWaiting(registration);
      registration.addEventListener('updatefound', () => {
        const installing = registration.installing;
        installing?.addEventListener('statechange', () => {
          if (installing.state === 'installed' && container.controller) {
            activateWaiting(registration);
          }
        });
      });
    }).catch(() => undefined);
  };

  container.addEventListener('controllerchange', () => {
    if (!hadController || window.sessionStorage.getItem(RELOAD_KEY)) return;
    window.sessionStorage.setItem(RELOAD_KEY, '1');
    window.location.reload();
  });

  if (document.readyState === 'complete') {
    start();
  } else {
    window.addEventListener('load', start, { once: true });
  }
}
