"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t, locale } = useLanguage();

  useEffect(() => {
    console.error("[KaushalaSetu ErrorBoundary]", error?.digest || "render_error");
  }, [error]);

  const title =
    locale === "en"
      ? "Something unexpected occurred"
      : "ಅನಿರೀಕ್ಷಿತ ದೋಷ ಸಂಭವಿಸಿದೆ";

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center space-y-5">
      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#a98445]/40 bg-[#f2ead8] text-[#a65e45]">
        <AlertTriangle className="h-7 w-7" aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1f211f]">
          {title}
        </h1>
        <p className="text-sm sm:text-base text-[#77746d]">
          {t.common.errorGeneric}
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Button type="button" onClick={() => reset()}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          {t.common.retry}
        </Button>
        <Link href="/">
          <Button variant="outline">
            <Home className="h-4 w-4" aria-hidden="true" />
            {t.nav.home}
          </Button>
        </Link>
      </div>
    </div>
  );
}
