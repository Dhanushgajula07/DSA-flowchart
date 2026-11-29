import React, { useEffect, useState } from 'react';
import { Download, Share, X, RefreshCw } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

const DISMISS_KEY = 'install-dismissed-v1';

/**
 * - Shows an "Install app" button when the browser allows it (Android/Chrome/Edge/desktop).
 * - Shows "Add to Home Screen" steps on iPhone/iPad, where the browser has no install button.
 * - Shows an "Update available" bar when a new version of the site has been downloaded.
 */
const InstallApp = () => {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIos, setShowIos] = useState(false);
  const [hidden, setHidden] = useState(() => {
    try { return localStorage.getItem(DISMISS_KEY) === '1'; } catch { return false; }
  });

  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW();

  useEffect(() => {
    if (isStandalone()) return;
    const onPrompt = (e: Event) => { e.preventDefault(); setDeferred(e as BeforeInstallPromptEvent); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    const onInstalled = () => setDeferred(null);
    window.addEventListener('appinstalled', onInstalled);
    if (isIos()) setShowIos(true);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const dismiss = () => {
    setHidden(true);
    try { localStorage.setItem(DISMISS_KEY, '1'); } catch { /* ignore */ }
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    setDeferred(null);
  };

  return (
    <>
      {needRefresh && (
        <div role="status" className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100001] flex items-center gap-3 rounded-xl bg-slate-900 text-white px-4 py-3 shadow-2xl">
          <RefreshCw size={16} />
          <span className="text-sm">A new version is ready.</span>
          <button onClick={() => updateServiceWorker(true)} className="rounded-lg bg-blue-600 px-3 py-1 text-sm font-semibold hover:bg-blue-700">Update</button>
          <button onClick={() => setNeedRefresh(false)} aria-label="Dismiss" className="opacity-70 hover:opacity-100"><X size={16} /></button>
        </div>
      )}

      {!hidden && (deferred || showIos) && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-24 sm:max-w-sm z-[99995] rounded-2xl border border-slate-300 dark:border-gray-600 bg-white dark:bg-gray-800 p-4 shadow-xl">
          <button onClick={dismiss} aria-label="Dismiss install prompt" className="absolute top-2 right-2 text-slate-400 hover:text-slate-700 dark:hover:text-white"><X size={16} /></button>
          <div className="flex items-start gap-3 pr-5">
            <img src="/android-chrome-192x192.png" alt="" className="w-12 h-12 rounded-xl" />
            <div className="min-w-0">
              <p className="font-semibold text-slate-800 dark:text-white">Install on your phone</p>
              {deferred ? (
                <>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">Works like an app, opens full screen, and your notes load even with a weak connection.</p>
                  <button onClick={install} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
                    <Download size={16} /> Install app
                  </button>
                </>
              ) : (
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Tap <Share size={14} className="inline -mt-1" /> <strong>Share</strong>, then <strong>Add to Home Screen</strong>.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default InstallApp;
