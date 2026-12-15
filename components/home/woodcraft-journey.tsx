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
  Layers,
  Maximize2,
} from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ImageLightbox = dynamic(
  () => import("@/components/ui/image-lightbox").then((m) => m.ImageLightbox),
  { ssr: false }
);

const WOODCRAFT_IMAGES = [
  "/journey/woodcraft/stage-01.jpg",
  "/journey/woodcraft/stage-02-frame.jpg",
  "/journey/woodcraft/stage-03.jpg",
  "/journey/woodcraft/stage-04.jpg",
  "/journey/woodcraft/stage-05.jpg",
];

export function WoodcraftJourney() {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activeStage, setActiveStage] = useState(0);
  const [showDrawing, setShowDrawing] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [nearViewport, setNearViewport] = useState(false);

  const stages = t.woodcraft.stages;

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

  const getStageSrc = (idx: number) => {
    if (idx === 1 && showDrawing) {
      return "/journey/woodcraft/stage-02-drawing.jpg";
    }
    return WOODCRAFT_IMAGES[idx];
  };

  const lightboxImages = stages.map((st, idx) => ({
    url: getStageSrc(idx),
    caption: `${st.code} — ${st.label}: ${st.body}`,
  }));

  return (
    <section
      ref={containerRef}
      aria-label={t.woodcraft.title}
      className={cn(
        "relative border-b border-[#dcd4c4] bg-[#f5f1e8] text-[#1f211f]",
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
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#a65e45]">
              {t.woodcraft.kicker}
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[#1f211f]">
              {t.woodcraft.title}
            </h2>
            <p className="text-sm sm:text-base text-[#77746d]">
              {t.woodcraft.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => handleStep(-1)}
              disabled={activeStage === 0}
              aria-label={t.woodcraft.prevStage}
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => handleStep(1)}
              disabled={activeStage === stages.length - 1}
              aria-label={t.woodcraft.nextStage}
            >
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Exhibition Stage + Narrative */}
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6 space-y-2.5">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md border border-[#dcd4c4] bg-[#ece6da]">
              {stages.map((st, idx) => {
                const isActive = idx === activeStage;
                const shouldMount =
                  isActive || (nearViewport && Math.abs(idx - activeStage) <= 1);
                if (!shouldMount) return null;
                const src = getStageSrc(idx);
                return (
                  <div
                    key={`${idx}-${src}`}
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
                      alt={`${st.label} — ${st.headline}`}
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

              <div className="pointer-events-none absolute left-3 top-3 rounded-sm border border-[#dcd4c4]/50 bg-[#1f211f]/85 px-2.5 py-1 font-mono text-xs text-[#f5f1e8]">
                0{activeStage + 1} / 05
              </div>

              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="absolute right-3 bottom-3 inline-flex h-10 w-10 items-center justify-center rounded-sm border border-[#dcd4c4]/50 bg-[#1f211f]/85 text-[#f5f1e8] hover:bg-[#a65e45] transition-colors cursor-pointer"
                aria-label="Inspect full-screen"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
            </div>

            {activeStage === 1 && (
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex rounded-md border border-[#dcd4c4] bg-[#fcfaf5] p-0.5">
                  <button
                    type="button"
                    onClick={() => setShowDrawing(true)}
                    className={cn(
                      "rounded-sm px-3 py-1.5 text-xs font-medium cursor-pointer",
                      showDrawing
                        ? "bg-[#1f211f] text-[#fcfaf5]"
                        : "text-[#1f211f]"
                    )}
                  >
                    <Layers className="mr-1 inline h-3.5 w-3.5" />
                    {t.woodcraft.compareDrawing}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDrawing(false)}
                    className={cn(
                      "rounded-sm px-3 py-1.5 text-xs font-medium cursor-pointer",
                      !showDrawing
                        ? "bg-[#a65e45] text-[#fcfaf5]"
                        : "text-[#1f211f]"
                    )}
                  >
                    {t.woodcraft.compareStructure}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-6 space-y-6">
            <div
              className="flex flex-wrap gap-2"
              role="tablist"
              aria-label={t.woodcraft.kicker}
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
                        ? "border-[#1f211f] bg-[#1f211f] text-[#fcfaf5] font-semibold"
                        : "border-[#dcd4c4] bg-[#fcfaf5] text-[#1f211f] hover:border-[#a65e45]"
                    )}
                  >
                    {st.code} · {st.label}
                  </button>
                );
              })}
            </div>

            <div className="space-y-3 border-l-2 border-[#a65e45] pl-5 py-1">
              <p className="font-mono text-xs tracking-widest text-[#a65e45]">
                {current.code} — {current.label}
              </p>
              <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1f211f]">
                {current.headline}
              </h3>
              <p className="text-base sm:text-lg text-[#1f211f] leading-relaxed">
                {current.body}
              </p>
              <p className="text-sm text-[#77746d] leading-relaxed">
                {current.detail}
              </p>
            </div>

            <div className="h-1 w-full overflow-hidden rounded-full bg-[#dcd4c4]">
              <div
                className="h-full bg-[#a65e45] transition-all duration-500"
                style={{ width: `${((activeStage + 1) / stages.length) * 100}%` }}
              />
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link href="/artisans?category=carpentry">
                <Button size="lg" variant="navy">
                  {t.woodcraft.ctaArtisans}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              <Link href="/enquiries/new">
                <Button size="lg" variant="outline">
                  {t.woodcraft.ctaEnquire}
                </Button>
              </Link>
            </div>

            <div className="flex items-center justify-between pt-1 lg:hidden text-xs text-[#77746d]">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                disabled={activeStage === 0}
                className="inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {t.woodcraft.prevStage}
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                disabled={activeStage === stages.length - 1}
                className="inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                {t.woodcraft.nextStage}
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
