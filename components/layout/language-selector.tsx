"use client";

import { Globe } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { useHydrated } from "@/lib/hooks/use-hydrated";
import { DEFAULT_LOCALE, getDictionary, type Locale } from "@/lib/i18n";

const OPTIONS: { code: Locale; shortLabel: string }[] = [
  { code: "kn", shortLabel: "ಕನ್ನಡ" },
  { code: "en", shortLabel: "English" },
  { code: "tcy", shortLabel: "ತುಳು" },
];

export function LanguageSelector({ compact = false }: { compact?: boolean }) {
  const hydrated = useHydrated();
  const { locale, setLocale, t } = useLanguage();
  const effectiveLocale = hydrated ? locale : DEFAULT_LOCALE;
  const effectiveT = hydrated ? t : getDictionary(DEFAULT_LOCALE);

  return (
    <div
      className="inline-flex items-center gap-1 rounded-lg border border-[#e2d8c8] bg-[#f2ece1] p-1"
      role="group"
      aria-label={effectiveT.languages.selectorLabel}
    >
      {!compact && (
        <Globe className="ml-1.5 h-4 w-4 text-[#9e4f28]" aria-hidden="true" />
      )}
      {OPTIONS.map((opt) => {
        const active = effectiveLocale === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            onClick={() => setLocale(opt.code)}
            aria-pressed={active}
            className={`min-h-8 rounded-md px-2.5 py-1 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              active
                ? "bg-[#1c2536] text-white shadow-xs"
                : "text-[#1c2536] hover:bg-white/70"
            }`}
          >
            {opt.shortLabel}
          </button>
        );
      })}
    </div>
  );
}
