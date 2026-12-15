"use client";

import { useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  RotateCcw,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
  SkipForward,
  Edit3,
} from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  WebSpeechProvider,
  type SpeechErrorCode,
  type SpeechLang,
} from "@/lib/voice/speech-provider";
import {
  applyStepAnswerToDraft,
  type OnboardingStepId,
} from "@/lib/voice/artisan-field-extractor";
import {
  getOnboardingQuestion,
  ONBOARDING_STEP_ORDER,
} from "@/lib/voice/onboarding-conversation";
import {
  getMissingOnboardingFields,
  type ArtisanOnboardingDraft,
} from "@/lib/voice/onboarding-schema";

type ListeningState = "idle" | "listening" | "stopped" | "unsupported" | "denied";

export function ArtisanOnboardingAssistant({
  draft,
  onUpdateDraft,
  onFinishToReview,
  onSwitchToManual,
}: {
  draft: ArtisanOnboardingDraft;
  onUpdateDraft: (next: ArtisanOnboardingDraft) => void;
  onFinishToReview: () => void;
  onSwitchToManual: () => void;
}) {
  const { t, locale } = useLanguage();
  const [speechLang, setSpeechLang] = useState<SpeechLang>(
    locale === "en" ? "en-IN" : "kn-IN"
  );
  const [stepIndex, setStepIndex] = useState(0);
  const [showSummary, setShowSummary] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimText, setInterimText] = useState("");
  const [listenState, setListenState] = useState<ListeningState>("idle");
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [ambiguityOptions, setAmbiguityOptions] = useState<number[] | null>(null);
  const providerRef = useRef<WebSpeechProvider | null>(null);

  useEffect(() => {
    const provider = new WebSpeechProvider();
    providerRef.current = provider;
    if (!provider.isSupported()) {
      queueMicrotask(() => setListenState("unsupported"));
    }
    return () => {
      provider.stop();
    };
  }, []);

  const currentStepId: OnboardingStepId =
    ONBOARDING_STEP_ORDER[stepIndex] || "name";
  const question = getOnboardingQuestion(
    currentStepId,
    draft.primaryCraft,
    locale
  );

  const stopRecording = () => {
    providerRef.current?.stop();
    setInterimText("");
    setListenState((prev) => (prev === "listening" ? "stopped" : prev));
  };

  const startRecording = () => {
    const provider = providerRef.current;
    if (!provider || !provider.isSupported()) {
      setListenState("unsupported");
      return;
    }
    setFeedbackMsg("");
    const started = provider.start(speechLang, {
      onInterim: (text) => setInterimText(text),
      onFinal: (text) => {
        setTranscript((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text));
      },
      onError: (code: SpeechErrorCode) => {
        setInterimText("");
        if (code === "permission-denied") {
          setListenState("denied");
        } else if (code === "unsupported") {
          setListenState("unsupported");
        } else {
          setListenState("stopped");
          if (code === "no-speech") {
            setFeedbackMsg(
              locale === "en"
                ? "No speech heard. Tap the microphone again or type your answer below."
                : "ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೊಮ್ಮೆ ಮೈಕ್ ಒತ್ತಿ ಮಾತನಾಡಿ ಅಥವಾ ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ."
            );
          } else if (code === "network") {
            setFeedbackMsg(
              locale === "en"
                ? "Voice recognition requires internet connection. You can type below."
                : "ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆಗೆ ಇಂಟರ್ನೆಟ್ ಅಗತ್ಯವಿದೆ. ದಯವಿಟ್ಟು ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ."
            );
          }
        }
      },
      onEnd: () => {
        setInterimText("");
        setListenState((prev) => (prev === "listening" ? "stopped" : prev));
      },
    });
    if (started) {
      setListenState("listening");
    }
  };

  const advanceStep = (nextIdx?: number) => {
    stopRecording();
    setTranscript("");
    setFeedbackMsg("");
    setAmbiguityOptions(null);
    const target = nextIdx ?? stepIndex + 1;
    if (target >= ONBOARDING_STEP_ORDER.length) {
      setShowSummary(true);
    } else {
      setStepIndex(target);
    }
  };

  const handleConfirmStep = () => {
    if (!transcript.trim()) {
      // Allow moving forward if draft already has a value for this step
      advanceStep();
      return;
    }

    const res = applyStepAnswerToDraft(currentStepId, transcript, draft);
    onUpdateDraft(res.nextDraft);

    if (res.nextDraft.experienceAmbiguous && res.nextDraft.experienceAmbiguous.length > 1) {
      setAmbiguityOptions(res.nextDraft.experienceAmbiguous);
      setFeedbackMsg(res.needsConfirmationMessage || "");
      return;
    }

    if (!res.understood) {
      setFeedbackMsg(
        locale === "en"
          ? "Could not extract clearly. Please edit the text or tap Record Again."
          : "ನಿಮ್ಮ ಉತ್ತರವನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ಗುರುತಿಸಲು ಆಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಪಠ್ಯವನ್ನು ತಿದ್ದುಪಡಿ ಮಾಡಿ ಅಥವಾ ಮತ್ತೆ ಹೇಳಿ."
      );
      return;
    }

    advanceStep();
  };

  const handleSelectAmbiguousYears = (years: number) => {
    onUpdateDraft({
      ...draft,
      experienceYears: years,
      experienceAmbiguous: undefined,
    });
    setAmbiguityOptions(null);
    setFeedbackMsg("");
    advanceStep();
  };

  const missingFields = getMissingOnboardingFields(draft);

  const stepMappingForMissing: Record<string, OnboardingStepId> = {
    displayName: "name",
    location: "location",
    craftCategories: "craft",
    experienceYears: "experience",
    skills: "skills",
    servicesOffered: "services",
    description: "description",
  };

  if (showSummary) {
    const labelMap: Record<string, string> = {
      goldsmith: t.crafts.goldsmith,
      carpentry: t.crafts.carpentry,
      blacksmith: t.crafts.blacksmith,
      "stone-sculpture": t.crafts.stoneSculpture,
      "other-traditional": t.crafts.otherTraditional,
    };

    const summaryRows: {
      step: OnboardingStepId;
      label: string;
      value: string;
      missing?: boolean;
    }[] = [
      {
        step: "name",
        label: t.artisans.nameLabel,
        value: draft.displayName || "—",
        missing: !draft.displayName,
      },
      {
        step: "location",
        label: t.artisans.locationLabel,
        value: draft.location
          ? `${draft.location} (${draft.district})`
          : "—",
        missing: !draft.location,
      },
      {
        step: "craft",
        label: t.artisans.filterCategory,
        value:
          draft.craftCategories.length > 0
            ? draft.craftCategories.map((c) => labelMap[c] || c).join(", ")
            : "—",
        missing: draft.craftCategories.length === 0,
      },
      {
        step: "experience",
        label: t.artisans.experienceLabel,
        value:
          draft.experienceYears !== undefined
            ? `${draft.experienceYears} ${t.artisans.yearsShort}`
            : "—",
        missing: draft.experienceYears === undefined,
      },
      {
        step: "skills",
        label: t.artisans.skills,
        value: draft.skills.length > 0 ? draft.skills.join(", ") : "—",
        missing: draft.skills.length === 0,
      },
      {
        step: "services",
        label: t.artisans.servicesOffered,
        value:
          draft.servicesOffered.length > 0
            ? draft.servicesOffered
                .map((s) => t.services[s as keyof typeof t.services] || s)
                .join(", ")
            : "—",
        missing: draft.servicesOffered.length === 0,
      },
      {
        step: "description",
        label: t.artisans.bioLabel,
        value: draft.description || "—",
        missing: !draft.description || draft.description.length < 10,
      },
      {
        step: "contact",
        label: t.artisans.contactPref,
        value: `${draft.preferredContactMethod}${draft.phone ? ` · ${draft.phone}` : ""}`,
      },
    ];

    return (
      <div className="space-y-5 rounded-xl border border-[#a98445]/60 bg-[#fcfaf5] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-[#dcd4c4] pb-4">
          <div className="space-y-1">
            <h2 className="font-editorial text-2xl font-semibold text-[#1f211f]">
              {t.voice.previewTitle}
            </h2>
            <p className="text-sm text-[#77746d]">
              {t.voice.editableReviewNotice}
            </p>
          </div>
          <CheckCircle2 className="h-7 w-7 text-[#2c6848] shrink-0" />
        </div>

        {missingFields.length > 0 && (
          <div className="rounded-lg border border-[#a98445] bg-[#fbf1dc] p-3.5 text-sm text-[#7d4e10] space-y-2">
            <p className="font-semibold">
              {locale === "en"
                ? "A few required details are still missing. Tap any field below to answer by voice, or edit in the form."
                : "ಕೆಲವು ಅಗತ್ಯ ವಿವರಗಳು ಬಾಕಿ ಇವೆ. ಕೆಳಗೆ ತಿದ್ದುಪಡಿ ಬಟನ್ ಒತ್ತಿ ಉತ್ತರಿಸಿ ಅಥವಾ ಮುಂದಿನ ಫಾರ್ಮ್‌ನಲ್ಲಿ ತುಂಬಿ."}
            </p>
            <div className="flex flex-wrap gap-2">
              {missingFields.map((mf) => {
                const targetStep = stepMappingForMissing[mf];
                const idx = ONBOARDING_STEP_ORDER.indexOf(targetStep);
                return (
                  <Button
                    key={mf}
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setShowSummary(false);
                      setStepIndex(idx >= 0 ? idx : 0);
                    }}
                  >
                    <Mic className="h-3.5 w-3.5" />
                    {getOnboardingQuestion(targetStep, draft.primaryCraft, locale)
                      .id}
                  </Button>
                );
              })}
            </div>
          </div>
        )}

        <div className="divide-y divide-[#dcd4c4] rounded-lg border border-[#dcd4c4] bg-[#f5f1e8]">
          {summaryRows.map((row) => {
            const idx = ONBOARDING_STEP_ORDER.indexOf(row.step);
            return (
              <div
                key={row.step}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-[#77746d]">
                      {row.label}
                    </span>
                    {row.missing && (
                      <Badge variant="warning">{t.common.required}</Badge>
                    )}
                  </div>
                  <p className="text-sm sm:text-base font-medium text-[#1f211f] break-words">
                    {row.value}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setShowSummary(false);
                    setStepIndex(idx >= 0 ? idx : 0);
                  }}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  {t.common.edit}
                </Button>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onSwitchToManual}>
            {t.voice.modeManualCta}
          </Button>
          <Button type="button" size="lg" onClick={onFinishToReview}>
            {t.voice.confirmAndContinue}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }

  const hints =
    locale === "en" ? question.quickHintsEn : question.quickHintsKn;

  return (
    <div className="space-y-5 rounded-xl border border-[#a98445]/60 bg-[#fcfaf5] p-5 sm:p-6">
      {/* Progress & Speech Language Switch */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#dcd4c4] pb-4">
        <div className="space-y-1">
          <span className="inline-flex items-center rounded-sm bg-[#f2ead8] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#7a5d27]">
            {locale === "en"
              ? `Question ${stepIndex + 1} of ${ONBOARDING_STEP_ORDER.length}`
              : `ಪ್ರಶ್ನೆ ${stepIndex + 1} / ${ONBOARDING_STEP_ORDER.length}`}
          </span>
          <div className="flex gap-1 pt-1" aria-hidden="true">
            {ONBOARDING_STEP_ORDER.map((st, idx) => (
              <span
                key={st}
                className={`h-1.5 w-6 rounded-full transition-colors ${
                  idx < stepIndex
                    ? "bg-[#2c6848]"
                    : idx === stepIndex
                    ? "bg-[#a65e45]"
                    : "bg-[#dcd4c4]"
                }`}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-md border border-[#dcd4c4] bg-[#f5f1e8] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setSpeechLang("kn-IN")}
              className={`rounded-sm px-2.5 py-1.5 font-medium cursor-pointer ${
                speechLang === "kn-IN"
                  ? "bg-[#1f211f] text-[#fcfaf5]"
                  : "text-[#1f211f]"
              }`}
            >
              ಕನ್ನಡ ಧ್ವನಿ
            </button>
            <button
              type="button"
              onClick={() => setSpeechLang("en-IN")}
              className={`rounded-sm px-2.5 py-1.5 font-medium cursor-pointer ${
                speechLang === "en-IN"
                  ? "bg-[#1f211f] text-[#fcfaf5]"
                  : "text-[#1f211f]"
              }`}
            >
              English Voice
            </button>
          </div>
        </div>
      </div>

      {/* Main Conversational Prompt */}
      <div className="space-y-1.5">
        <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1f211f] leading-snug">
          {locale === "en" ? question.questionEn : question.questionKn}
        </h2>
        <p className="text-sm text-[#77746d]">
          {locale === "en" ? question.helperEn : question.helperKn}
        </p>
      </div>

      {/* Quick Tap Helper Chips */}
      {hints && hints.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {hints.map((hint) => (
            <button
              key={hint}
              type="button"
              onClick={() =>
                setTranscript((prev) =>
                  prev.trim() ? `${prev.trim()}, ${hint}` : hint
                )
              }
              className="min-h-9 rounded-md border border-[#dcd4c4] bg-[#f5f1e8] px-3 py-1.5 text-xs sm:text-sm font-medium text-[#1f211f] hover:border-[#a65e45] cursor-pointer"
            >
              + {hint}
            </button>
          ))}
        </div>
      )}

      {/* Large Friendly Microphone Controls */}
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-[#dcd4c4] bg-[#f5f1e8] p-5 text-center">
        {listenState === "listening" ? (
          <Button
            type="button"
            variant="destructive"
            size="lg"
            onClick={stopRecording}
            className="min-h-14 rounded-full px-8 text-base font-semibold animate-pulse"
          >
            <MicOff className="h-5 w-5" aria-hidden="true" />
            {t.voice.stopListening}
          </Button>
        ) : (
          <Button
            type="button"
            size="lg"
            onClick={startRecording}
            disabled={listenState === "unsupported"}
            className="min-h-14 rounded-full px-8 text-base font-semibold"
          >
            <Mic className="h-5 w-5" aria-hidden="true" />
            {t.voice.startListening}
          </Button>
        )}

        <p className="text-xs sm:text-sm font-medium text-[#1f211f]" role="status" aria-live="polite">
          {listenState === "listening"
            ? t.voice.statusListening
            : listenState === "denied"
            ? t.voice.statusPermissionDenied
            : listenState === "unsupported"
            ? t.voice.statusUnsupported
            : t.voice.micPermissionGuide}
        </p>

        {interimText && (
          <p className="text-sm italic text-[#a65e45]">{interimText}...</p>
        )}
      </div>

      {/* Ambiguity Confirmation Prompt (e.g. 10 vs 20 years) */}
      {ambiguityOptions && ambiguityOptions.length > 1 && (
        <div className="rounded-lg border border-[#a98445] bg-[#fbf1dc] p-4 space-y-2.5">
          <p className="text-sm font-semibold text-[#7d4e10]">{feedbackMsg}</p>
          <div className="flex flex-wrap gap-2">
            {ambiguityOptions.map((num) => (
              <Button
                key={num}
                type="button"
                size="sm"
                onClick={() => handleSelectAmbiguousYears(num)}
              >
                {num} {t.artisans.yearsShort}
              </Button>
            ))}
          </div>
        </div>
      )}

      {feedbackMsg && !ambiguityOptions && (
        <div className="flex items-start gap-2 rounded-lg border border-[#a98445]/50 bg-[#fbf1dc] p-3 text-sm text-[#7d4e10]">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Recognized Text Preview & Edit */}
      <div className="space-y-1.5">
        <label
          htmlFor="voice-step-transcript"
          className="block text-sm font-medium text-[#1f211f]"
        >
          {t.voice.editTranscriptLabel}
        </label>
        <Textarea
          id="voice-step-transcript"
          rows={3}
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder={t.voice.manualFallbackHint}
          className="bg-white"
        />
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap gap-2">
          {stepIndex > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => advanceStep(stepIndex - 1)}
            >
              {t.common.previous}
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setTranscript("");
              setFeedbackMsg("");
              startRecording();
            }}
            disabled={listenState === "unsupported"}
          >
            <RotateCcw className="h-4 w-4" />
            {t.voice.repeatQuestion}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => advanceStep()}
          >
            <SkipForward className="h-4 w-4" />
            {t.voice.skipQuestion}
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              stopRecording();
              setShowSummary(true);
            }}
          >
            {t.voice.previewTitle}
          </Button>
          <Button type="button" onClick={handleConfirmStep}>
            {t.voice.confirmAndContinue}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Privacy Notice & Manual Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-[#dcd4c4] pt-3 text-xs text-[#77746d]">
        <p className="flex items-start gap-1.5">
          <ShieldCheck className="h-4 w-4 text-[#2c6848] shrink-0" />
          <span>{t.voice.privacyNotice}</span>
        </p>
        <button
          type="button"
          onClick={() => {
            stopRecording();
            onSwitchToManual();
          }}
          className="shrink-0 font-semibold text-[#a65e45] underline underline-offset-2 cursor-pointer"
        >
          {t.voice.modeManualCta}
        </button>
      </div>
    </div>
  );
}
