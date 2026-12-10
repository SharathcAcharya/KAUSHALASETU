"use client";

import Link from "next/link";
import { ArrowRight, Gem, Hammer, Anvil, Landmark, Sparkles, Coins } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";

const DISCIPLINE_VISUALS: Record<
  string,
  {
    icon: React.ComponentType<{ className?: string }>;
    accentBg: string;
    accentText: string;
    spanClass: string;
  }
> = {
  goldsmithing: {
    icon: Gem,
    accentBg: "bg-[#1f211f]",
    accentText: "text-[#f5f1e8]",
    spanClass: "lg:col-span-2",
  },
  silversmithing: {
    icon: Coins,
    accentBg: "bg-[#fcfaf5]",
    accentText: "text-[#1f211f]",
    spanClass: "lg:col-span-1",
  },
  woodcraft: {
    icon: Hammer,
    accentBg: "bg-[#ece6da]",
    accentText: "text-[#1f211f]",
    spanClass: "lg:col-span-2",
  },
  blacksmithing: {
    icon: Anvil,
    accentBg: "bg-[#fcfaf5]",
    accentText: "text-[#1f211f]",
    spanClass: "lg:col-span-1",
  },
  "stone-carving": {
    icon: Landmark,
    accentBg: "bg-[#fcfaf5]",
    accentText: "text-[#1f211f]",
    spanClass: "lg:col-span-1",
  },
  "other-crafts": {
    icon: Sparkles,
    accentBg: "bg-[#f2ead8]",
    accentText: "text-[#1f211f]",
    spanClass: "lg:col-span-2",
  },
};

export function CraftDiscovery() {
  const { t } = useLanguage();

  return (
    <section className="border-b border-[#dcd4c4] bg-[#f5f1e8] py-14 sm:py-18">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#a65e45]">
            {t.craftDiscovery.kicker}
          </p>
          <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-[#1f211f]">
            {t.craftDiscovery.title}
          </h2>
          <p className="text-sm sm:text-base text-[#77746d]">
            {t.craftDiscovery.subtitle}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {t.craftDiscovery.disciplines.map((d, idx) => {
            const style = DISCIPLINE_VISUALS[d.id] || DISCIPLINE_VISUALS["other-crafts"];
            const IconComp = style.icon;
            const href = d.query
              ? `/artisans?category=${encodeURIComponent(d.categorySlug)}&q=${encodeURIComponent(d.query)}`
              : `/artisans?category=${encodeURIComponent(d.categorySlug)}`;
            const isDark = d.id === "goldsmithing";

            return (
              <Link
                key={d.id}
                href={href}
                className={`group flex flex-col justify-between rounded-md border border-[#dcd4c4] p-6 transition-colors hover:border-[#a98445] ${style.accentBg} ${style.accentText} ${style.spanClass}`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[#a98445]">
                      0{idx + 1}
                    </span>
                    <IconComp
                      className={`h-5 w-5 ${
                        isDark ? "text-[#a98445]" : "text-[#a65e45]"
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="font-editorial text-2xl font-semibold">
                    {d.title}
                  </h3>
                  <p
                    className={`text-xs font-medium tracking-wide ${
                      isDark ? "text-[#a98445]" : "text-[#a65e45]"
                    }`}
                  >
                    {d.subtitle}
                  </p>
                  <p
                    className={`text-sm leading-relaxed ${
                      isDark ? "text-[#dcd4c4]" : "text-[#77746d]"
                    }`}
                  >
                    {d.description}
                  </p>
                </div>

                <div className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
                  <span>{t.craftDiscovery.exploreCta}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
