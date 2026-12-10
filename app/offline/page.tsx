"use client";

import { WifiOff, RefreshCw } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand/brand-logo";

export default function OfflinePage() {
  const { t } = useLanguage();

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-16 text-center space-y-6">
      <BrandLogo variant="emblem" className="h-16 w-16" />
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#ece6da] text-[#a65e45]">
        <WifiOff className="h-6 w-6" aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1f211f]">
          {t.pwa.offlineTitle}
        </h1>
        <p className="text-sm sm:text-base text-[#77746d]">
          {t.pwa.offlineBody}
        </p>
      </div>
      <p className="rounded-md border border-[#dcd4c4] bg-[#fcfaf5] p-4 text-xs sm:text-sm text-[#77746d]">
        {t.pwa.offlineRequiresInternet}
      </p>
      <Button onClick={() => window.location.reload()} size="lg">
        <RefreshCw className="h-4 w-4" />
        {t.pwa.offlineRetry}
      </Button>
    </div>
  );
}
