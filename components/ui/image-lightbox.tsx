"use client";

import { useEffect, useRef, useState } from "react";
import { X, ZoomIn, ZoomOut, ChevronLeft, ChevronRight } from "lucide-react";

export interface LightboxImage {
  url: string;
  caption?: string;
}

export function ImageLightbox({
  images,
  initialIndex = 0,
  open,
  onClose,
}: {
  images: LightboxImage[];
  initialIndex?: number;
  open: boolean;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(initialIndex);
  const [zoomed, setZoomed] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      setIndex(initialIndex);
      setZoomed(false);
    });
  }, [initialIndex, open]);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    queueMicrotask(() => dialogRef.current?.focus());

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") setIndex((i) => (i > 0 ? i - 1 : images.length - 1));
      if (e.key === "ArrowRight") setIndex((i) => (i < images.length - 1 ? i + 1 : 0));
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, images.length, onClose]);

  if (!open || images.length === 0) return null;
  const current = images[index] || images[0];

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#1f211f]/95 p-4 focus:outline-none"
      role="dialog"
      aria-modal="true"
      aria-label={current.caption || "Image preview"}
    >
      <div className="flex w-full max-w-5xl items-center justify-between pb-3 text-[#f5f1e8]">
        <span className="font-mono text-xs">
          {index + 1} / {images.length}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#dcd4c4]/30 text-[#f5f1e8] hover:bg-[#fcfaf5]/10 cursor-pointer"
            aria-label={zoomed ? "Zoom out" : "Zoom in"}
          >
            {zoomed ? <ZoomOut className="h-5 w-5" /> : <ZoomIn className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#dcd4c4]/30 text-[#f5f1e8] hover:bg-[#fcfaf5]/10 cursor-pointer"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="relative flex max-h-[78vh] w-full max-w-5xl items-center justify-center overflow-auto">
        {images.length > 1 && (
          <button
            type="button"
            onClick={() => setIndex((i) => (i > 0 ? i - 1 : images.length - 1))}
            className="absolute left-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#1f211f]/80 text-[#f5f1e8] hover:bg-[#a98445] cursor-pointer"
            aria-label="Previous image"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={current.url}
          alt={current.caption || "Preview"}
          onClick={() => setZoomed((z) => !z)}
          className={`max-h-[75vh] rounded-md object-contain transition-transform duration-300 cursor-zoom-in ${
            zoomed ? "scale-150 cursor-zoom-out" : "scale-100"
          }`}
        />

        {images.length > 1 && (
          <button
            type="button"
            onClick={() => setIndex((i) => (i < images.length - 1 ? i + 1 : 0))}
            className="absolute right-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#1f211f]/80 text-[#f5f1e8] hover:bg-[#a98445] cursor-pointer"
            aria-label="Next image"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>

      {current.caption && (
        <p className="mt-3 max-w-2xl text-center text-sm text-[#dcd4c4]">
          {current.caption}
        </p>
      )}
    </div>
  );
}
