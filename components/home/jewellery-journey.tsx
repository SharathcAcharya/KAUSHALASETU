"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Maximize2,
} from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ImageLightbox = dynamic(
  () => import("@/components/ui/image-lightbox").then((m) => m.ImageLightbox),
  { ssr: false }
);

const GOLDSMITH_IMAGES = [
  "/journey/goldsmith/stage-01.jpg",
  "/journey/goldsmith/stage-02.jpg",
  "/journey/goldsmith/stage-03.jpg",
  "/journey/goldsmith/stage-04.jpg",
  "/journey/goldsmith/stage-05.jpg",
];

export function JewelleryJourney() {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activeStage, setActiveStage] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [nearViewport, setNearViewport] = useState(false);

  const stages = t.journey.stages;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      queueMicrotask(() => setNearViewport(true));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    queueMicrotask(update);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;

    let rafId = 0;
    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const el = containerRef.current;
        if (!el || window.innerWidth < 1024) return;
        const rect = el.getBoundingClientRect();
        const scrollable = el.offsetHeight - window.innerHeight;
        if (scrollable <= 0) return;
        const raw = Math.min(1, Math.max(0, -rect.top / scrollable));
        const idx = Math.min(stages.length - 1, Math.floor(raw * stages.length));
        setActiveStage(idx);
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [reducedMotion, stages.length]);

  const current = stages[activeStage] || stages[0];

  const handleStep = (delta: number) => {
    setActiveStage((prev) =>
      Math.max(0, Math.min(stages.length - 1, prev + delta))
    );
  };

  const lightboxImages = stages.map((st, idx) => ({
    url: GOLDSMITH_IMAGES[idx],
    caption: `${st.code} — ${st.label}: ${st.body}`,
  }));

  return (
    <section
      ref={containerRef}
      aria-label={t.journey.title}
      className={cn(
        "relative border-b border-[#dcd4c4] bg-[#1f211f] text-[#f5f1e8]",
        !reducedMotion && "lg:min-h-[320vh]"
      )}
    >
      <div
        className={cn(
          "mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-14",
          !reducedMotion &&
            "lg:sticky lg:top-16 lg:flex lg:min-h-[calc(100vh-4rem)] lg:flex-col lg:justify-center"
        )}
      >
        {/* Header */}
        <div className="mb-8 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#a98445]">
              {t.journey.kicker}
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[#fcfaf5]">
              {t.journey.title}
            </h2>
            <p className="text-sm sm:text-base text-[#dcd4c4]">
              {t.journey.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => handleStep(-1)}
              disabled={activeStage === 0}
              aria-label={t.journey.prevStage}
              className="border-[#a98445]/40 bg-transparent text-[#f5f1e8] hover:bg-[#a98445]/20"
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => handleStep(1)}
              disabled={activeStage === stages.length - 1}
              aria-label={t.journey.nextStage}
              className="border-[#a98445]/40 bg-transparent text-[#f5f1e8] hover:bg-[#a98445]/20"
            >
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Cinematic Exhibition Frame + Editorial Copy */}
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6 space-y-2.5">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md border border-[#a98445]/35 bg-[#141514]">
              {GOLDSMITH_IMAGES.map((src, idx) => {
                const isActive = idx === activeStage;
                const shouldMount =
                  isActive || (nearViewport && Math.abs(idx - activeStage) <= 1);
                if (!shouldMount) return null;
                return (
                  <div
                    key={src}
                    className={cn(
                      "absolute inset-0 transition-all duration-700 ease-out",
                      isActive
                        ? "opacity-100 scale-100"
                        : "opacity-0 scale-[1.03] pointer-events-none"
                    )}
                    aria-hidden={!isActive}
                  >
                    <Image
                      src={src}
                      alt={`${stages[idx]?.label || "Goldsmith"} — ${stages[idx]?.headline || ""}`}
                      fill
                      loading="lazy"
                      decoding="async"
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className={cn(
                        "object-cover transition-transform duration-[6000ms] ease-out",
                        isActive && !reducedMotion ? "scale-105" : "scale-100"
                      )}
                    />
                  </div>
                );
              })}

              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#141514]/80 to-transparent" />

              <div className="pointer-events-none absolute left-3 top-3 rounded-sm border border-[#a98445]/40 bg-[#1f211f]/85 px-2.5 py-1 font-mono text-xs text-[#f5f1e8]">
                0{activeStage + 1} / 05
              </div>

              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="absolute right-3 bottom-3 inline-flex h-10 w-10 items-center justify-center rounded-sm border border-[#a98445]/50 bg-[#1f211f]/85 text-[#f5f1e8] hover:bg-[#a98445] hover:text-[#1f211f] transition-colors cursor-pointer"
                aria-label="Inspect full-screen"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <div
              className="flex flex-wrap gap-2"
              role="tablist"
              aria-label={t.journey.kicker}
            >
              {stages.map((st, idx) => {
                const isActive = idx === activeStage;
                return (
                  <button
                    key={st.code}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveStage(idx)}
                    className={cn(
                      "min-h-10 rounded-sm border px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer",
                      isActive
                        ? "border-[#a98445] bg-[#a98445] text-[#1f211f] font-semibold"
                        : "border-[#dcd4c4]/25 bg-transparent text-[#dcd4c4] hover:border-[#a98445]/60"
                    )}
                  >
                    {st.code} · {st.label}
                  </button>
                );
              })}
            </div>

            <div className="space-y-3 border-l-2 border-[#a98445] pl-5 py-1">
              <p className="font-mono text-xs tracking-widest text-[#a98445]">
                {current.code} — {current.label}
              </p>
              <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#fcfaf5]">
                {current.headline}
              </h3>
              <p className="text-base sm:text-lg text-[#f5f1e8] leading-relaxed">
                {current.body}
              </p>
              <p className="text-sm text-[#dcd4c4] leading-relaxed">
                {current.detail}
              </p>
            </div>

            <div className="h-1 w-full overflow-hidden rounded-full bg-[#dcd4c4]/20">
              <div
                className="h-full bg-[#a98445] transition-all duration-500"
                style={{ width: `${((activeStage + 1) / stages.length) * 100}%` }}
              />
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link href="/artisans?category=goldsmith">
                <Button
                  size="lg"
                  className="bg-[#a98445] text-[#1f211f] hover:bg-[#bd9652] font-semibold"
                >
                  {t.journey.ctaArtisans}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              <Link href="/heritage">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-[#dcd4c4]/40 bg-transparent text-[#fcfaf5] hover:bg-[#fcfaf5]/10"
                >
                  {t.journey.ctaHeritage}
                </Button>
              </Link>
            </div>

            <div className="flex items-center justify-between pt-1 lg:hidden text-xs text-[#dcd4c4]">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                disabled={activeStage === 0}
                className="inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {t.journey.prevStage}
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                disabled={activeStage === stages.length - 1}
                className="inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                {t.journey.nextStage}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {lightboxOpen && (
        <ImageLightbox
          images={lightboxImages}
          initialIndex={activeStage}
          open={lightboxOpen}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </section>
  );
}
