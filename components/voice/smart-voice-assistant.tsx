"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Sparkles, AlertCircle, RotateCcw } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  extractCraftFromSpeech,
  type ExtractedCraftData,
} from "@/lib/voice/craft-extractor";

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

export function SmartVoiceAssistant({
  onExtract,
  title,
  placeholder,
}: {
  onExtract: (data: ExtractedCraftData) => void;
  title?: string;
  placeholder?: string;
}) {
  const { t, locale } = useLanguage();
  const [speechLang, setSpeechLang] = useState<"kn-IN" | "en-IN">(
    locale === "en" ? "en-IN" : "kn-IN"
  );
  const [transcript, setTranscript] = useState("");
  const [interimText, setInterimText] = useState("");
  const [status, setStatus] = useState<VoiceStatus>("ready");
  const [extractedMsg, setExtractedMsg] = useState("");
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
      rec.lang = speechLang;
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
          setTranscript((prev) =>
            (prev.trim() ? prev.trim() + " " : "") + finalChunk.trim()
          );
        }
      };

      rec.onerror = (event) => {
        if (
          event.error === "not-allowed" ||
          event.error === "service-not-allowed"
        ) {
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

  const handleExtract = () => {
    if (!transcript.trim()) return;
    const extracted = extractCraftFromSpeech(transcript);
    onExtract(extracted);
    setExtractedMsg(
      locale === "en"
        ? "Details extracted into the form below. Please review and edit before saving."
        : "ಮಾಹಿತಿಯನ್ನು ಕೆಳಗಿನ ಫಾರ್ಮ್‌ಗೆ ತುಂಬಲಾಗಿದೆ. ಉಳಿಸುವ ಮೊದಲು ದಯವಿಟ್ಟು ಪರಿಶೀಲಿಸಿ."
    );
  };

  return (
    <div className="space-y-3 rounded-lg border border-[#a98445]/45 bg-[#f5f1e8] p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold text-[#1f211f]">
            {title ||
              (locale === "en"
                ? "Voice-Assisted Smart Draft (Kannada / English)"
                : "ಧ್ವನಿ ಆಧಾರಿತ ಸ್ಮಾರ್ಟ್ ಡ್ರಾಫ್ಟ್ (ಕನ್ನಡ / English)")}
          </p>
          <p className="text-xs text-[#77746d]">
            {locale === "en"
              ? "Speak naturally or type below, then click Extract to auto-fill fields for review."
              : "ಸಹಜವಾಗಿ ಮಾತನಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ, ನಂತರ ಫಾರ್ಮ್ ತುಂಬಲು ಬಟನ್ ಒತ್ತಿರಿ."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-sm border border-[#dcd4c4] bg-[#fcfaf5] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setSpeechLang("kn-IN")}
              className={`rounded-sm px-2 py-1 font-medium cursor-pointer ${
                speechLang === "kn-IN"
                  ? "bg-[#1f211f] text-[#fcfaf5]"
                  : "text-[#1f211f]"
              }`}
            >
              ಕನ್ನಡ
            </button>
            <button
              type="button"
              onClick={() => setSpeechLang("en-IN")}
              className={`rounded-sm px-2 py-1 font-medium cursor-pointer ${
                speechLang === "en-IN"
                  ? "bg-[#1f211f] text-[#fcfaf5]"
                  : "text-[#1f211f]"
              }`}
            >
              English
            </button>
          </div>

          {status === "listening" ? (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={stopListening}
              className="animate-pulse"
            >
              <MicOff className="h-4 w-4" />
              {t.voice.stopListening}
            </Button>
          ) : (
            <Button
              type="button"
              variant="navy"
              size="sm"
              onClick={startListening}
              disabled={status === "unsupported"}
            >
              <Mic className="h-4 w-4" />
              {t.voice.startListening}
            </Button>
          )}
        </div>
      </div>

      {(status === "unsupported" || status === "denied") && (
        <div className="flex items-center gap-2 rounded-md bg-[#fbf1dc] px-3 py-2 text-xs text-[#7d4e10]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>
            {status === "denied"
              ? t.voice.statusPermissionDenied
              : t.voice.statusUnsupported}
          </span>
        </div>
      )}

      {interimText && (
        <p className="text-xs italic text-[#a65e45]">{interimText}...</p>
      )}

      <Textarea
        rows={3}
        value={transcript}
        onChange={(e) => setTranscript(e.target.value)}
        placeholder={
          placeholder ||
          (locale === "en"
            ? 'Example: "I make traditional gold jewellery, including Mallige Sara, Karimani and Kasatali..."'
            : 'ಉದಾಹರಣೆ: "ನಾನು ಮಲ್ಲಿಗೆ ಸರ, ಕರಿಮಣಿ ಮತ್ತು ಕಾಸುತಾಳಿ ಚಿನ್ನದ ಆಭರಣಗಳನ್ನು 15 ವರ್ಷಗಳಿಂದ ಮಾಡುತ್ತಿದ್ದೇನೆ..."')
        }
        className="bg-[#fcfaf5]"
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            onClick={handleExtract}
            disabled={!transcript.trim()}
          >
            <Sparkles className="h-4 w-4" />
            {locale === "en" ? "Extract & Fill Form" : "ಮಾಹಿತಿ ತೆಗೆದು ಫಾರ್ಮ್ ತುಂಬಿ"}
          </Button>
          {transcript && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setTranscript("");
                setExtractedMsg("");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.voice.clearText}
            </Button>
          )}
        </div>
        {extractedMsg && (
          <p className="text-xs font-medium text-[#225238]">{extractedMsg}</p>
        )}
      </div>
    </div>
  );
}
