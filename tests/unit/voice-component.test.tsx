import "@testing-library/jest-dom/vitest";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/components/providers/language-provider";
import { ArtisanOnboardingAssistant } from "@/components/voice/artisan-onboarding-assistant";
import { createEmptyOnboardingDraft } from "@/lib/voice/onboarding-schema";

describe("ArtisanOnboardingAssistant UI component", () => {
  it("renders Kannada Question 1 and updates draft when user types/speaks and confirms", () => {
    let latestDraft = createEmptyOnboardingDraft();
    const onUpdate = vi.fn((next) => {
      latestDraft = next;
    });

    const { rerender } = render(
      <LanguageProvider initialLocale="kn">
        <ArtisanOnboardingAssistant
          draft={latestDraft}
          onUpdateDraft={onUpdate}
          onFinishToReview={vi.fn()}
          onSwitchToManual={vi.fn()}
        />
      </LanguageProvider>
    );

    expect(screen.getByText("ನಿಮ್ಮ ಹೆಸರು ಏನು?")).toBeInTheDocument();
    const input = screen.getByLabelText(/ಗುರುತಿಸಿದ ಪಠ್ಯ/);
    fireEvent.change(input, { target: { value: "ನನ್ನ ಹೆಸರು ಶಂಕರ ಆಚಾರ್ಯ" } });
    fireEvent.click(screen.getByRole("button", { name: /ದೃಢೀಕರಿಸಿ/ }));

    expect(onUpdate).toHaveBeenCalled();
    expect(latestDraft.displayName).toBe("ಶಂಕರ ಆಚಾರ್ಯ");

    rerender(
      <LanguageProvider initialLocale="kn">
        <ArtisanOnboardingAssistant
          draft={latestDraft}
          onUpdateDraft={onUpdate}
          onFinishToReview={vi.fn()}
          onSwitchToManual={vi.fn()}
        />
      </LanguageProvider>
    );

    expect(
      screen.getByText("ನೀವು ಯಾವ ಊರಿನಲ್ಲಿ ವಾಸಿಸುತ್ತೀರಿ ಅಥವಾ ಕೆಲಸ ಮಾಡುತ್ತೀರಿ?")
    ).toBeInTheDocument();
  });
});
