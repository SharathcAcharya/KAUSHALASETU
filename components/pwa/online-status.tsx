"use client";

import { useEffect, useState } from "react";
import { WifiOff, RefreshCw } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";

export function OnlineStatus() {
  const { t } = useLanguage();
  const [isOffline, setIsOffline] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    const updateOnline = () => setIsOffline(!navigator.onLine);
    queueMicrotask(updateOnline);

    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          if (reg.waiting) {
            setWaitingWorker(reg.waiting);
          }
          reg.addEventListener("updatefound", () => {
            const next = reg.installing;
            if (!next) return;
            next.addEventListener("statechange", () => {
              if (next.state === "installed" && navigator.serviceWorker.controller) {
                setWaitingWorker(next);
              }
            });
          });
        })
        .catch(() => {
          // Ignore SW registration failure in unsupported contexts
        });
    }

    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
    };
  }, []);

  const handleRefresh = () => {
    waitingWorker?.postMessage({ type: "SKIP_WAITING" });
    window.location.reload();
  };

  if (!isOffline && !waitingWorker) return null;

  return (
    <div className="border-b border-[#dcd4c4] bg-[#1f211f] px-4 py-2 text-xs sm:text-sm text-[#f5f1e8]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        {isOffline && (
          <div className="flex items-center gap-2">
            <WifiOff className="h-4 w-4 text-[#a98445] shrink-0" />
            <span>{t.pwa.offlineBanner}</span>
          </div>
        )}
        {waitingWorker && (
          <div className="flex items-center gap-3 ml-auto">
            <span>{t.pwa.updateAvailable}</span>
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-1 rounded-sm bg-[#a98445] px-2.5 py-1 text-xs font-semibold text-[#1f211f] cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
              {t.pwa.refreshNow}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
