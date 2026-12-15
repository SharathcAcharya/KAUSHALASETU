import { expect, test, type Page } from "@playwright/test";

function attachHydrationMonitor(page: Page) {
  const hydrationErrors: string[] = [];
  const runtimeErrors: string[] = [];

  page.on("console", (msg) => {
    const text = msg.text();
    if (
      /hydrat|did not match|server rendered html|won't be patched up/i.test(text)
    ) {
      hydrationErrors.push(`${msg.type()}: ${text}`);
      return;
    }
    if (msg.type() === "error") {
      const locUrl = msg.location()?.url || "";
      // Ignore local 404s specifically for Vercel edge analytics scripts when running outside Vercel deployment
      if (/_vercel\/(insights|speed-insights)\/script\.js/i.test(text) || /_vercel\/(insights|speed-insights)\/script\.js/i.test(locUrl)) {
        return;
      }
      runtimeErrors.push(`${text} (${locUrl})`);
    }
  });

  page.on("pageerror", (err) => {
    runtimeErrors.push(`PAGEERROR: ${err.message}`);
  });

  return { hydrationErrors, runtimeErrors };
}

test.describe("Hydration, Auth Navbar & Multi-Route Stability E2E", () => {
  test("homepage, public routes, repeated reloads, and language persistence have zero hydration errors on desktop and mobile", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const { hydrationErrors, runtimeErrors } = attachHydrationMonitor(page);

    const artisansRes = await page.request.get("/api/artisans?limit=1");
    const artisansJson = await artisansRes.json().catch(() => null);
    const firstArtisanId: string | undefined =
      artisansJson?.data?.artisans?.[0]?._id;

    const heritageRes = await page.request.get("/api/heritage?limit=1");
    const heritageJson = await heritageRes.json().catch(() => null);
    const firstHeritageId: string | undefined =
      heritageJson?.data?.designs?.[0]?._id;

    const routes = [
      "/",
      "/artisans",
      ...(firstArtisanId ? [`/artisans/${firstArtisanId}`] : []),
      "/heritage",
      ...(firstHeritageId ? [`/heritage/${firstHeritageId}`] : []),
      "/login",
      "/register",
      "/register/artisan",
      "/register/customer",
      "/dashboard",
      "/dashboard/artisan",
      "/dashboard/customer",
    ];

    await page.setViewportSize({ width: 1440, height: 900 });
    for (const route of routes) {
      await page.goto(route, { waitUntil: "networkidle" });
      await page.waitForTimeout(250);
    }

    // Verify unauthenticated desktop navbar renders Login and Register after hydration
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator('header a[href="/register"]')).toBeVisible();
    await expect(page.locator('header a[href="/login"]')).toBeVisible();

    // Repeated refreshes in Kannada
    await page.reload({ waitUntil: "networkidle" });
    await page.reload({ waitUntil: "networkidle" });

    // Switch to English in localStorage and reload repeatedly (tests Suspense + LanguageProvider hydration)
    await page.getByRole("button", { name: "English" }).first().click();
    await expect(page.locator('header a[href="/register"]')).toContainText("Register");
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator('header a[href="/register"]')).toContainText("Register");

    // Switch to Tulu and reload
    await page.getByRole("button", { name: "ತುಳು" }).first().click();
    await page.reload({ waitUntil: "networkidle" });

    // Mobile viewport check + mobile drawer navigation
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    const mobileMenuBtn = page.locator("header button[aria-expanded]");
    await expect(mobileMenuBtn).toBeVisible();
    await mobileMenuBtn.click();
    await expect(page.locator('header nav[aria-label="Mobile"]')).toBeVisible();
    await expect(page.locator('header a[href="/register"]').last()).toBeVisible();

    const hasOverflowMobile = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflowMobile).toBe(false);

    expect(hydrationErrors).toEqual([]);
    expect(runtimeErrors).toEqual([]);
  });
});
