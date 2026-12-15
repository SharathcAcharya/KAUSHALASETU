"use client";

import Image from "next/image";
import { useLanguage } from "@/components/providers/language-provider";
import { cn } from "@/lib/utils";

export type BrandLogoVariant = "full" | "compact" | "emblem";

export function BrandLogo({
  variant = "compact",
  className,
  priority = false,
}: {
  variant?: BrandLogoVariant;
  className?: string;
  priority?: boolean;
}) {
  const { t } = useLanguage();

  if (variant === "full") {
    return (
      <div
        className={cn(
          "inline-flex items-center justify-center rounded-xl border border-[#e2d8c8] bg-[#faf7f2] p-3 sm:p-4 shadow-xs",
          className
        )}
      >
        <Image
          src="/brand/kaushalasetu-logo.png"
          alt="KaushalaSetu — Digital Heritage and Business Empowerment for Traditional Artisans"
          width={1536}
          height={1024}
          sizes="(max-width: 640px) 340px, 420px"
          priority={priority}
          className="h-auto w-full max-w-[340px] sm:max-w-[420px] object-contain"
        />
      </div>
    );
  }

  if (variant === "emblem") {
    return (
      <div
        className={cn(
          "inline-flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#e2d8c8] bg-[#faf7f2] p-1",
          className
        )}
      >
        <Image
          src="/brand/kaushalasetu-emblem.png"
          alt={t.meta.siteName}
          width={512}
          height={512}
          sizes="44px"
          priority={priority}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  // Compact variant: crisp emblem + Kannada/English wordmark for headers & mobile nav
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#e2d8c8] bg-[#faf7f2] p-0.5 shadow-2xs">
        <Image
          src="/brand/kaushalasetu-emblem.png"
          alt={t.meta.siteName}
          width={512}
          height={512}
          sizes="(max-width: 640px) 40px, 44px"
          priority={priority}
          className="h-full w-full object-contain"
        />
      </span>
      <div className="flex flex-col">
        <span className="text-lg sm:text-xl font-bold leading-tight tracking-tight text-[#1c2536]">
          {t.meta.siteName}
        </span>
        <span className="hidden sm:block text-[11px] font-medium text-[#546070] leading-none">
          {t.home.heroBadge}
        </span>
      </div>
    </div>
  );
}
