import '@fortawesome/fontawesome-free/css/all.min.css';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import {
  initNativeNotifications,
  refreshNotificationPermissionState,
} from './utils/pushNotifications';

(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};

const origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  origConsoleError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
};

void initNativeNotifications().then(() => refreshNotificationPermissionState());

const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    // Install the newly precached app shell and reload the open PWA.
    void updateSW(true);
  },
  onOfflineReady() {
    // App shell precached for instant offline startup
  },
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;

    // Browsers may suspend an installed PWA for long periods. Check again
    // whenever the Admin app becomes visible/online, and periodically while open.
    const checkForAdminUpdate = () => {
      if (document.visibilityState !== 'visible' || !navigator.onLine) return;
      void registration.update().catch((error: unknown) => {
        console.warn('Admin PWA update check failed:', error);
      });
    };

    window.addEventListener('focus', checkForAdminUpdate);
    window.addEventListener('online', checkForAdminUpdate);
    document.addEventListener('visibilitychange', checkForAdminUpdate);
    window.setInterval(checkForAdminUpdate, 60_000);
    window.setTimeout(checkForAdminUpdate, 1_500);
  },
});

createRoot(document.getElementById('root')!).render(<App />);
