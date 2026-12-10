"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "ks_pwa_install_dismissed";

export function InstallPrompt() {
  const { t } = useLanguage();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    if (isStandalone) return;

    try {
      if (window.sessionStorage.getItem(DISMISS_KEY) === "1") {
        return;
      }
    } catch {
      // ignore
    }

    const ua = window.navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua);
    if (isIos) {
      queueMicrotask(() => {
        setShowIosHint(true);
        setDismissed(false);
      });
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setDismissed(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setDeferredPrompt(null);
      setDismissed(true);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
  };

  if (dismissed || (!deferredPrompt && !showIosHint)) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-md rounded-lg border border-[#a98445]/50 bg-[#fcfaf5] p-4 shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-sm font-bold text-[#1f211f]">
            {t.pwa.installTitle}
          </p>
          <p className="text-xs text-[#77746d]">
            {showIosHint ? t.pwa.iosHint : t.pwa.installDesc}
          </p>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={t.pwa.dismiss}
          className="rounded-md p-1 text-[#77746d] hover:bg-[#ece6da] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      {deferredPrompt && (
        <div className="mt-3 flex gap-2">
          <Button size="sm" onClick={handleInstall}>
            <Download className="h-4 w-4" />
            {t.pwa.installButton}
          </Button>
          <Button size="sm" variant="ghost" onClick={handleDismiss}>
            {t.pwa.dismiss}
          </Button>
        </div>
      )}
    </div>
  );
}
