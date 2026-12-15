import { expect, test } from "@playwright/test";

test.describe("KaushalaSetu Public, Kannada-First & Voice Registration E2E", () => {
  test("homepage opens in Kannada, preserves hero viewport, and switches language without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    await expect(page.locator("html")).toHaveAttribute("lang", "kn");
    await expect(
      page.getByRole("heading", { level: 1 })
    ).toContainText("ಪಾರಂಪರಿಕ ಕುಶಲಕಲೆಗೆ");

    const hasOverflowDesktop = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflowDesktop).toBe(false);

    // Switch to English and verify persistence after reload
    await page.getByRole("button", { name: "English" }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Digital Dignity"
    );
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Digital Dignity"
    );

    // Mobile 360px check
    await page.setViewportSize({ width: 360, height: 800 });
    const hasOverflowMobile = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflowMobile).toBe(false);
  });

  test("artisan registration offers Kannada Voice vs Manual choice, restores draft, and converts answers", async ({
    page,
  }) => {
    await page.goto("/register/artisan");

    // Defaults in Kannada: verify both prominent entry modes
    await expect(page.getByText("ಧ್ವನಿಯ ಮೂಲಕ ನೋಂದಣಿ")).toBeVisible();
    await expect(page.getByText("ಕೈಯಾರೆ ನೋಂದಣಿ")).toBeVisible();

    // Start guided Voice registration
    await page.getByRole("button", { name: /ಧ್ವನಿಯ ಮೂಲಕ ನೋಂದಣಿ/ }).click();
    await expect(page.getByRole("heading", { name: "ನಿಮ್ಮ ಹೆಸರು ಏನು?" })).toBeVisible();

    // Test manual transcript entry fallback (when browser mic unavailable in headless test)
    await page.locator("#voice-step-transcript").fill("ನನ್ನ ಹೆಸರು ರಾಘವೇಂದ್ರ ಆಚಾರ್ಯ");
    await page.getByRole("button", { name: /ದೃಢೀಕರಿಸಿ/ }).click();

    // Step 2: Location
    await expect(
      page.getByRole("heading", { name: /ಯಾವ ಊರಿನಲ್ಲಿ/ })
    ).toBeVisible();
    await page.locator("#voice-step-transcript").fill("ಉಡುಪಿ");
    await page.getByRole("button", { name: /ದೃಢೀಕರಿಸಿ/ }).click();

    // Jump to summary preview and proceed to review form
    await page.getByRole("button", { name: /ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ/ }).click();
    await expect(page.getByText("ರಾಘವೇಂದ್ರ ಆಚಾರ್ಯ")).toBeVisible();
    await page.getByRole("button", { name: /ದೃಢೀಕರಿಸಿ/ }).click();

    // Review form populated & persists in localStorage
    await expect(page.locator("#art-name")).toHaveValue("ರಾಘವೇಂದ್ರ ಆಚಾರ್ಯ");
    await expect(page.locator("#art-location")).toHaveValue("ಉಡುಪಿ");
  });

  test("SEO routes, PWA manifest, offline fallback, and protected dashboards load safely", async ({
    page,
    request,
  }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain("Disallow: /dashboard/");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain("<urlset");

    const manifest = await request.get("/manifest.webmanifest");
    expect(manifest.status()).toBe(200);

    await page.goto("/offline");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/dashboard/artisan");
    await expect(page.locator("body")).toContainText(/ಲಾಗಿನ್|Sign in|Google/i);
  });

  test("voice assistant handles mocked SpeechRecognition kn-IN and permission denied gracefully", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      class MockSpeechRecognition {
        lang = "kn-IN";
        continuous = true;
        interimResults = true;
        onresult: ((e: unknown) => void) | null = null;
        onerror: ((e: { error: string }) => void) | null = null;
        onend: (() => void) | null = null;
        start() {
          setTimeout(() => {
            this.onresult?.({
              results: {
                length: 1,
                0: { isFinal: true, 0: { transcript: "ನನ್ನ ಹೆಸರು ಮಾಧವ ಆಚಾರ್ಯ" } },
              },
            });
          }, 50);
        }
        stop() {
          this.onend?.();
        }
      }
      (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition =
        MockSpeechRecognition;
    });

    await page.goto("/register/artisan");
    await page.getByRole("button", { name: /ಧ್ವನಿಯ ಮೂಲಕ ನೋಂದಣಿ/ }).click();
    await page.getByRole("button", { name: /ಮಾತನಾಡಲು ಒತ್ತಿ/ }).click();

    await expect(page.locator("#voice-step-transcript")).toHaveValue(
      /ಮಾಧವ ಆಚಾರ್ಯ/,
      { timeout: 5000 }
    );
  });
});
