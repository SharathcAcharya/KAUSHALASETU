import "@testing-library/jest-dom/vitest";
import React, { Suspense, act } from "react";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { renderToString } from "react-dom/server";
import { hydrateRoot, type Root } from "react-dom/client";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

type AuthListener = (user: MockFirebaseUser | null) => void | Promise<void>;

interface MockFirebaseUser {
  uid: string;
  email: string;
  displayName: string;
  getIdToken: () => Promise<string>;
}

let activeAuthListener: AuthListener | null = null;
const mockSignOut = vi.fn(async () => {
  if (activeAuthListener) {
    await activeAuthListener(null);
  }
});

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("next/image", () => ({
  default: ({
    priority: _priority,
    fill: _fill,
    ...props
  }: React.ImgHTMLAttributes<HTMLImageElement> & {
    priority?: boolean;
    fill?: boolean;
  }) => {
    void _priority;
    void _fill;
    /* eslint-disable-next-line @next/next/no-img-element */
    return <img alt={props.alt || ""} {...props} />;
  },
}));

vi.mock("firebase/auth", () => ({
  onAuthStateChanged: vi.fn((_auth: unknown, cb: AuthListener) => {
    activeAuthListener = cb;
    return () => {
      if (activeAuthListener === cb) {
        activeAuthListener = null;
      }
    };
  }),
  signInWithPopup: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  updateProfile: vi.fn(),
  signOut: (...args: unknown[]) => mockSignOut(...(args as [])),
}));

vi.mock("@/lib/auth/firebase-client", () => ({
  isFirebaseClientConfigured: () => true,
  getFirebaseClientAuth: () => ({
    auth: { name: "mock-auth" },
    provider: { providerId: "google.com" },
  }),
}));

import { LanguageProvider } from "@/components/providers/language-provider";
import { AuthProvider } from "@/components/providers/auth-provider";
import { Navbar } from "@/components/layout/navbar";
import { NotificationBell } from "@/components/layout/notification-bell";
import { LOCALE_COOKIE_NAME } from "@/lib/i18n";

function AppShellWithNavbar({ children }: { children?: React.ReactNode }) {
  return (
    <LanguageProvider initialLocale="kn">
      <AuthProvider>
        <Suspense fallback={<div data-testid="navbar-suspense-fallback" />}>
          <Navbar />
        </Suspense>
        {children}
      </AuthProvider>
    </LanguageProvider>
  );
}

describe("Navbar, AuthProvider, and NotificationBell hydration regression suite", () => {
  beforeEach(() => {
    activeAuthListener = null;
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("matches server-rendered Navbar placeholder during initial client hydration and resolves to Login/Register", async () => {
    // Even if saved locale is English in browser storage, SSR & initial hydration must match Kannada shell
    window.localStorage.setItem(LOCALE_COOKIE_NAME, "en");

    const ssrHtml = renderToString(<AppShellWithNavbar />);
    expect(ssrHtml).toContain("bg-[#ece6da]/70");
    expect(ssrHtml).not.toContain('href="/register"');
    expect(ssrHtml).not.toContain('href="/login"');

    const container = document.createElement("div");
    container.innerHTML = ssrHtml;
    document.body.appendChild(container);

    const recoverableErrors: unknown[] = [];
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    let root: Root | null = null;
    await act(async () => {
      root = hydrateRoot(container, <AppShellWithNavbar />, {
        onRecoverableError: (err) => {
          recoverableErrors.push(err);
        },
      });
    });

    expect(recoverableErrors).toHaveLength(0);
    const hydrationConsoleErrors = consoleErrorSpy.mock.calls
      .flat()
      .map(String)
      .filter((msg) => /hydrat|did not match|server rendered/i.test(msg));
    expect(hydrationConsoleErrors).toHaveLength(0);

    // Emit unauthenticated state from Firebase onAuthStateChanged
    expect(activeAuthListener).not.toBeNull();
    await act(async () => {
      await activeAuthListener?.(null);
    });

    await waitFor(() => {
      expect(container.querySelector('a[href="/login"]')).not.toBeNull();
      expect(container.querySelector('a[href="/register"]')).not.toBeNull();
    });

    await act(async () => {
      root?.unmount();
    });
    container.remove();
  });

  it.each([
    {
      role: "customer" as const,
      artisanOnboardingCompleted: undefined,
      expectedHref: "/dashboard/customer",
      expectedLabelFragment: /Customer|ಗ್ರಾಹಕರು/,
    },
    {
      role: "artisan" as const,
      artisanOnboardingCompleted: true,
      expectedHref: "/dashboard/artisan",
      expectedLabelFragment: /Artisan|ಕುಶಲಕರ್ಮಿ/,
    },
    {
      role: "artisan" as const,
      artisanOnboardingCompleted: false,
      expectedHref: "/register/artisan",
      expectedLabelFragment: /Artisan|ಕುಶಲಕರ್ಮಿ/,
    },
    {
      role: "coordinator" as const,
      artisanOnboardingCompleted: undefined,
      expectedHref: "/dashboard/coordinator",
      expectedLabelFragment: /Coordinator|ಸಂಯೋಜಕರು/,
    },
    {
      role: "admin" as const,
      artisanOnboardingCompleted: undefined,
      expectedHref: "/dashboard/admin",
      expectedLabelFragment: /Administrator|ನಿರ್ವಾಹಕರು/,
    },
  ])(
    "renders role-specific Navbar dashboard controls for $role (onboarding=$artisanOnboardingCompleted)",
    async ({ role, artisanOnboardingCompleted, expectedHref, expectedLabelFragment }) => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async (input: RequestInfo | URL) => {
          const url = String(input);
          if (url.includes("/api/auth/session")) {
            return new Response(
              JSON.stringify({
                ok: true,
                data: {
                  user: {
                    id: `user-${role}`,
                    email: `${role}@example.com`,
                    displayName: `Test ${role}`,
                    photoURL: "",
                    role,
                    preferredLanguage: "kn",
                    artisanOnboardingCompleted,
                    savedArtisanIds: [],
                  },
                },
              }),
              { status: 200, headers: { "Content-Type": "application/json" } }
            );
          }
          return new Response(
            JSON.stringify({ ok: true, data: { notifications: [], unreadCount: 0 } }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        })
      );

      render(<AppShellWithNavbar />);

      // Before Firebase resolves, loading placeholder is rendered cleanly
      expect(screen.queryByRole("link", { name: /ಲಾಗಿನ್|Sign In/i })).toBeNull();

      await act(async () => {
        await activeAuthListener?.({
          uid: `fb-${role}`,
          email: `${role}@example.com`,
          displayName: `Test ${role}`,
          getIdToken: async () => `token-${role}`,
        });
      });

      await waitFor(() => {
        const dashLink = document.querySelector(`a[href="${expectedHref}"]`);
        expect(dashLink).not.toBeNull();
        expect(dashLink?.getAttribute("aria-label") || "").toMatch(expectedLabelFragment);
      });

      expect(screen.getByRole("button", { name: /ಲಾಗ್ ಔಟ್|Sign Out/i })).toBeInTheDocument();
    }
  );

  it("keeps NotificationBell empty during SSR and clears/refreshes notifications on account switch and sign out", async () => {
    const ssrHtml = renderToString(
      <LanguageProvider initialLocale="kn">
        <AuthProvider>
          <NotificationBell />
        </AuthProvider>
      </LanguageProvider>
    );
    expect(ssrHtml).toBe("");

    let currentRoleFetch = "userA";
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/api/auth/session")) {
        const authHeader = (init?.headers as Record<string, string>)?.Authorization || "";
        const isA = authHeader.includes("token-A");
        currentRoleFetch = isA ? "userA" : "userB";
        return new Response(
          JSON.stringify({
            ok: true,
            data: {
              user: {
                id: isA ? "mongo-user-A" : "mongo-user-B",
                email: isA ? "a@example.com" : "b@example.com",
                displayName: isA ? "User A" : "User B",
                photoURL: "",
                role: "customer",
                preferredLanguage: "kn",
                savedArtisanIds: [],
              },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.includes("/api/notifications")) {
        const authHeader = (init?.headers as Record<string, string>)?.Authorization || "";
        if (authHeader.includes("token-A") && currentRoleFetch === "userA") {
          return new Response(
            JSON.stringify({
              ok: true,
              data: {
                notifications: [
                  {
                    _id: "notif-a-1",
                    type: "enquiry",
                    titleKn: "ಬಳಕೆದಾರ A ಸೂಚನೆ",
                    titleEn: "User A Private Alert",
                    messageKn: "A ಸಂದೇಶ",
                    messageEn: "Private message for A",
                    isRead: false,
                    createdAt: "2026-01-01T00:00:00.000Z",
                  },
                ],
                unreadCount: 1,
              },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        return new Response(
          JSON.stringify({
            ok: true,
            data: {
              notifications: [
                {
                  _id: "notif-b-1",
                  type: "order",
                  titleKn: "ಬಳಕೆದಾರ B ಸೂಚನೆ",
                  titleEn: "User B Alert",
                  messageKn: "B ಸಂದೇಶ",
                  messageEn: "Message for B",
                  isRead: true,
                  createdAt: "2026-01-02T00:00:00.000Z",
                },
              ],
              unreadCount: 0,
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ ok: true, data: {} }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<AppShellWithNavbar />);

    // No notifications fetch before authentication finishes
    expect(fetchMock).not.toHaveBeenCalled();

    // Sign in User A
    await act(async () => {
      await activeAuthListener?.({
        uid: "uid-A",
        email: "a@example.com",
        displayName: "User A",
        getIdToken: async () => "token-A",
      });
    });

    const bellBtn = await screen.findByRole("button", { name: /ಸೂಚನೆಗಳು|Notifications/i });
    await waitFor(() => {
      expect(bellBtn).toHaveTextContent("1");
    });

    fireEvent.click(bellBtn);
    expect(await screen.findByText("ಬಳಕೆದಾರ A ಸೂಚನೆ")).toBeInTheDocument();

    // Switch directly to User B: dropdown must close and User A's notification must NOT leak
    await act(async () => {
      await activeAuthListener?.({
        uid: "uid-B",
        email: "b@example.com",
        displayName: "User B",
        getIdToken: async () => "token-B",
      });
    });

    await waitFor(() => {
      expect(screen.queryByText("ಬಳಕೆದಾರ A ಸೂಚನೆ")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: /ಸೂಚನೆಗಳು|Notifications/i })).not.toHaveTextContent("1");
    });

    fireEvent.click(screen.getByRole("button", { name: /ಸೂಚನೆಗಳು|Notifications/i }));
    expect(await screen.findByText("ಬಳಕೆದಾರ B ಸೂಚನೆ")).toBeInTheDocument();
    expect(screen.queryByText("ಬಳಕೆದಾರ A ಸೂಚನೆ")).not.toBeInTheDocument();

    // Sign out: bell hides completely and auth controls revert to Login/Register
    await act(async () => {
      await activeAuthListener?.(null);
    });

    await waitFor(() => {
      expect(screen.queryByRole("button", { name: /ಸೂಚನೆಗಳು|Notifications/i })).toBeNull();
      expect(document.querySelector('a[href="/login"]')).not.toBeNull();
      expect(document.querySelector('a[href="/register"]')).not.toBeNull();
    });
  });
});
