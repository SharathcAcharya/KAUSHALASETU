export type SpeechLang = "kn-IN" | "en-IN";

export type SpeechErrorCode =
  | "unsupported"
  | "permission-denied"
  | "no-speech"
  | "network"
  | "aborted"
  | "unknown";

export interface SpeechCallbacks {
  onInterim?: (text: string) => void;
  onFinal?: (text: string) => void;
  onError?: (code: SpeechErrorCode) => void;
  onEnd?: () => void;
}

export interface SpeechProviderInterface {
  readonly id: string;
  isSupported: () => boolean;
  start: (lang: SpeechLang, callbacks: SpeechCallbacks) => boolean;
  stop: () => void;
}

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

export const BROWSER_SPEECH_SUPPORT_MATRIX = [
  {
    environment: "Chrome on Android",
    support: "High (Web Speech API supported)",
    notes: "Supports kn-IN & en-IN via Google cloud speech service; requires active internet and mic permission.",
  },
  {
    environment: "Chrome / Edge on Desktop",
    support: "High (Web Speech API supported)",
    notes: "Supports kn-IN & en-IN; stops automatically on prolonged silence in some versions.",
  },
  {
    environment: "Safari / iOS (iPhone / iPad)",
    support: "Limited / Partial",
    notes: "Siri Dictation keyboard is reliable fallback; webkitSpeechRecognition kn-IN accuracy varies.",
  },
  {
    environment: "Firefox / In-App WebViews",
    support: "Unsupported",
    notes: "Automatically switches to manual Kannada/English typing fallback without blocking registration.",
  },
] as const;

export function getBrowserSpeechConstructor():
  | (new () => SpeechRecognitionLike)
  | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export class WebSpeechProvider implements SpeechProviderInterface {
  readonly id = "web-speech-api";
  private recognition: SpeechRecognitionLike | null = null;

  isSupported(): boolean {
    return getBrowserSpeechConstructor() !== null;
  }

  start(lang: SpeechLang, callbacks: SpeechCallbacks): boolean {
    const Ctor = getBrowserSpeechConstructor();
    if (!Ctor) {
      callbacks.onError?.("unsupported");
      return false;
    }

    this.stop();

    try {
      const rec = new Ctor();
      rec.lang = lang;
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
        callbacks.onInterim?.(interimChunk.trim());
        if (finalChunk.trim()) {
          callbacks.onFinal?.(finalChunk.trim());
        }
      };

      rec.onerror = (event) => {
        const err = event.error;
        if (err === "not-allowed" || err === "service-not-allowed") {
          callbacks.onError?.("permission-denied");
        } else if (err === "no-speech") {
          callbacks.onError?.("no-speech");
        } else if (err === "network") {
          callbacks.onError?.("network");
        } else if (err === "aborted") {
          callbacks.onError?.("aborted");
        } else {
          callbacks.onError?.("unknown");
        }
      };

      rec.onend = () => {
        callbacks.onEnd?.();
      };

      this.recognition = rec;
      rec.start();
      return true;
    } catch {
      callbacks.onError?.("unknown");
      return false;
    }
  }

  stop(): void {
    try {
      this.recognition?.stop();
    } catch {
      // Ignore already-stopped recognition errors
    }
    this.recognition = null;
  }
}
