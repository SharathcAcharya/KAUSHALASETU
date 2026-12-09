"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, AlertCircle, RotateCcw } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type VoiceStatus = "ready" | "listening" | "stopped" | "unsupported" | "denied";

export function KannadaVoiceInput({
  value,
  onChange,
  onVoiceUsed,
  placeholder,
  id = "kannada-voice-textarea",
  label,
}: {
  value: string;
  onChange: (nextValue: string) => void;
  onVoiceUsed?: () => void;
  placeholder?: string;
  id?: string;
  label?: string;
}) {
  const { t, locale } = useLanguage();
  const [status, setStatus] = useState<VoiceStatus>("ready");
  const [interimText, setInterimText] = useState("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    if (!win.SpeechRecognition && !win.webkitSpeechRecognition) {
      queueMicrotask(() => setStatus("unsupported"));
    }
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const startListening = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setStatus("unsupported");
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = "kn-IN";
      rec.continuous = true;
      rec.interimResults = true;

      rec.onresult = (event) => {
        let finalChunk = "";
        let interimChunk = "";
        for (let i = 0; i < event.results.length; i += 1) {
          const res = event.results[i];
          const text = res[0]?.transcript ?? "";
          if (res.isFinal) {
            finalChunk += text + " ";
          } else {
            interimChunk += text;
          }
        }
        setInterimText(interimChunk);
        if (finalChunk.trim()) {
          const prefix = value.trim() ? value.trim() + " " : "";
          onChange(prefix + finalChunk.trim());
          onVoiceUsed?.();
        }
      };

      rec.onerror = (event) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setStatus("denied");
        } else {
          setStatus("stopped");
        }
      };

      rec.onend = () => {
        setInterimText("");
        setStatus((prev) => (prev === "listening" ? "stopped" : prev));
      };

      recognitionRef.current = rec;
      rec.start();
      setStatus("listening");
    } catch {
      setStatus("unsupported");
    }
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setInterimText("");
    setStatus("stopped");
  };

  const statusText =
    status === "listening"
      ? t.voice.statusListening
      : status === "stopped"
      ? t.voice.statusStopped
      : status === "unsupported"
      ? t.voice.statusUnsupported
      : status === "denied"
      ? t.voice.statusPermissionDenied
      : t.voice.statusReady;

  return (
    <div className="space-y-3 rounded-xl border border-[#e2d8c8] bg-[#f2ece1]/50 p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          {label && (
            <label htmlFor={id} className="block text-base font-semibold text-[#1c2536]">
              {label}
            </label>
          )}
          <p className="text-xs sm:text-sm text-[#546070]">{t.voice.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          {status === "listening" ? (
            <Button
              type="button"
              variant="destructive"
              onClick={stopListening}
              className="animate-pulse"
            >
              <MicOff className="h-5 w-5" aria-hidden="true" />
              {t.voice.stopListening}
            </Button>
          ) : (
            <Button
              type="button"
              variant="navy"
              onClick={startListening}
              disabled={status === "unsupported"}
            >
              <Mic className="h-5 w-5" aria-hidden="true" />
              {t.voice.startListening}
            </Button>
          )}
          {value.trim().length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onChange("")}
              title={t.voice.clearText}
              aria-label={t.voice.clearText}
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Status bar */}
      <div
        className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs sm:text-sm font-medium ${
          status === "listening"
            ? "bg-[#9e4f28]/15 text-[#833f1e]"
            : status === "unsupported" || status === "denied"
            ? "bg-[#fef3c7] text-[#854d0e]"
            : "bg-white text-[#546070] border border-[#e2d8c8]"
        }`}
        role="status"
        aria-live="polite"
      >
        {(status === "unsupported" || status === "denied") && (
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span>{statusText}</span>
      </div>

      {locale === "tcy" && (
        <p className="rounded-lg border border-[#b88428]/40 bg-[#f5ebd6] px-3 py-2 text-xs text-[#7a5410]">
          {t.voice.tuluExperimentalNotice}
        </p>
      )}

      {interimText && (
        <p className="text-sm italic text-[#9e4f28] px-1">
          {interimText}...
        </p>
      )}

      <Textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={4}
        className="bg-white text-base leading-relaxed"
      />

      <p className="text-xs text-[#546070]">
        {t.voice.editableReviewNotice} {t.voice.manualFallbackHint}
      </p>
    </div>
  );
}
