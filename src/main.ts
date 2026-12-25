import { startApp } from './ui/app.ts';

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startApp, { once: true });
else startApp();

// Returning profiles must not sit on a stale cached index: the service worker is
// network-first for navigations (see public/sw.js) and its own update check
// bypasses the HTTP cache.
if ('serviceWorker' in navigator) {
  // The CSP enforces Trusted Types: mint the worker URL through a policy that
  // only ever allows this one same-origin script.
  const trustedTypes = (window as unknown as {
    trustedTypes?: { createPolicy(name: string, rules: { createScriptURL(url: string): string }): { createScriptURL(url: string): string } };
  }).trustedTypes;
  const swUrl = trustedTypes
    ? trustedTypes
        .createPolicy('shno-sw', {
          createScriptURL: (url: string): string => {
            if (url !== './sw.js') throw new Error('blocked worker URL');
            return url;
          },
        })
        .createScriptURL('./sw.js')
    : './sw.js';
  navigator.serviceWorker
    .register(swUrl as string, { scope: './', updateViaCache: 'none' })
    .then((registration) => registration.update())
    .catch(() => undefined);
}
