import "@testing-library/jest-dom/vitest";
import React, { act } from "react";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const mockAuthState = vi.hoisted(() => ({
  currentUser: null as null | {
    uid: string;
    email: string;
    displayName: string;
    getIdToken: (forceRefresh?: boolean) => Promise<string>;
  },
  listener: null as null | ((user: unknown) => void | Promise<void>),
}));

vi.mock("firebase/auth", () => ({
  onAuthStateChanged: vi.fn((_auth: unknown, cb: (user: unknown) => void | Promise<void>) => {
    mockAuthState.listener = cb;
    return () => {
      if (mockAuthState.listener === cb) {
        mockAuthState.listener = null;
      }
    };
  }),
  signInWithPopup: vi.fn(async () => {
    const user = {
      uid: "google-uid-1",
      email: "google-artisan@example.com",
      displayName: "Google Artisan",
      getIdToken: vi.fn(async (force?: boolean) => (force ? "google-tok-fresh" : "google-tok-1")),
    };
    mockAuthState.currentUser = user;
    return { user };
  }),
  signInWithEmailAndPassword: vi.fn(async (_auth: unknown, email: string) => {
    const user = {
      uid: "email-uid-1",
      email,
      displayName: "Email Artisan",
      getIdToken: vi.fn(async (force?: boolean) => (force ? "email-tok-fresh" : "email-tok-1")),
    };
    mockAuthState.currentUser = user;
    return { user };
  }),
  createUserWithEmailAndPassword: vi.fn(async (_auth: unknown, email: string) => {
    const user = {
      uid: "email-signup-uid",
      email,
      displayName: "",
      getIdToken: vi.fn(async (force?: boolean) => (force ? "signup-tok-fresh" : "signup-tok-1")),
    };
    mockAuthState.currentUser = user;
    // Simulate Firebase firing onAuthStateChanged right after signup before updateProfile finishes
    if (mockAuthState.listener) {
      void mockAuthState.listener(user);
    }
    return { user };
  }),
  updateProfile: vi.fn(async (user: { displayName: string }, patch: { displayName?: string }) => {
    if (patch.displayName) user.displayName = patch.displayName;
  }),
  sendPasswordResetEmail: vi.fn(async () => {}),
  signOut: vi.fn(async () => {
    mockAuthState.currentUser = null;
    if (mockAuthState.listener) await mockAuthState.listener(null);
  }),
}));

vi.mock("@/lib/auth/firebase-client", () => ({
  isFirebaseClientConfigured: () => true,
  getFirebaseClientAuth: () => ({
    auth: {
      get currentUser() {
        return mockAuthState.currentUser;
      },
    },
    provider: { providerId: "google.com" },
  }),
}));

import { LanguageProvider } from "@/components/providers/language-provider";
import { AuthProvider, useAuth } from "@/components/providers/auth-provider";
import { CloudinaryImageUpload } from "@/components/upload/cloudinary-image-upload";
import { dictionaries } from "@/lib/i18n";

function TokenProbe({ onToken }: { onToken: (tok: string | null) => void }) {
  const { signUpWithEmail, getIdToken, appUser } = useAuth();
  return (
    <div>
      <button
        type="button"
        onClick={async () => {
          await signUpWithEmail("artisan@example.com", "secret123", "Test Artisan");
          const immediateTok = await getIdToken();
          onToken(immediateTok);
        }}
      >
        signup-and-read-token
      </button>
      <span data-testid="app-user-name">{appUser?.displayName || ""}</span>
    </div>
  );
}

describe("Unified Email/Password + Google Auth & Image Upload Regression", () => {
  beforeEach(() => {
    mockAuthState.currentUser = null;
    mockAuthState.listener = null;
    vi.restoreAllMocks();
    if (!URL.createObjectURL) {
      Object.defineProperty(URL, "createObjectURL", {
        value: vi.fn(() => "blob:mock-preview"),
        configurable: true,
      });
    } else {
      vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-preview");
    }
    if (!URL.revokeObjectURL) {
      Object.defineProperty(URL, "revokeObjectURL", {
        value: vi.fn(),
        configurable: true,
      });
    } else {
      vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    }
  });

  afterEach(() => {
    cleanup();
  });

  it("removes misleading Google-only authRequired message from kn, en, and tcy dictionaries", () => {
    expect(dictionaries.kn.common.authRequired).not.toMatch(/google/i);
    expect(dictionaries.en.common.authRequired).not.toMatch(/google/i);
    expect(dictionaries.tcy.common.authRequired).not.toMatch(/google/i);
    expect(dictionaries.kn.artisans.profilePhotoAuthHint).toMatch(/ಇಮೇಲ್|Google/);
    expect(dictionaries.en.artisans.profilePhotoAuthHint).toMatch(/Email/i);
  });

  it("returns live ID token immediately after email/password signup without stale closure null", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/auth/session")) {
        return new Response(
          JSON.stringify({
            ok: true,
            data: {
              user: {
                id: "mongo-email-1",
                email: "artisan@example.com",
                displayName: "Test Artisan",
                photoURL: "",
                role: "customer",
                preferredLanguage: "kn",
                savedArtisanIds: [],
              },
            },
          }),
          { status: 201, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ ok: false }), { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);

    let capturedToken: string | null = null;
    render(
      <LanguageProvider initialLocale="kn">
        <AuthProvider>
          <TokenProbe onToken={(tok) => (capturedToken = tok)} />
        </AuthProvider>
      </LanguageProvider>
    );

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "signup-and-read-token" }));
    });

    await waitFor(() => {
      expect(capturedToken).toBe("signup-tok-1");
      expect(screen.getByTestId("app-user-name")).toHaveTextContent("Test Artisan");
    });

    // Only one /api/auth/session request fired (no E11000 race with onAuthStateChanged)
    const sessionCalls = fetchMock.mock.calls.filter(([u]) =>
      String(u).includes("/api/auth/session")
    );
    expect(sessionCalls).toHaveLength(1);
  });

  it("retries once on 401 USER_NOT_FOUND by syncing session and uploads image for email/password artisan", async () => {
    mockAuthState.currentUser = {
      uid: "email-artisan-uid",
      email: "artisan@example.com",
      displayName: "Email Artisan",
      getIdToken: vi.fn(async (force?: boolean) => (force ? "fresh-email-token" : "initial-email-token")),
    };

    let uploadAttempt = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/api/auth/session")) {
        return new Response(
          JSON.stringify({
            ok: true,
            data: {
              user: {
                id: "mongo-art-1",
                email: "artisan@example.com",
                displayName: "Email Artisan",
                photoURL: "",
                role: "artisan",
                preferredLanguage: "kn",
                savedArtisanIds: [],
              },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.includes("/api/upload")) {
        uploadAttempt += 1;
        if (uploadAttempt === 1) {
          return new Response(
            JSON.stringify({
              ok: false,
              error: { code: "USER_NOT_FOUND", message: "User not found" },
            }),
            { status: 401, headers: { "Content-Type": "application/json" } }
          );
        }
        const authHdr = (init?.headers as Record<string, string>)?.Authorization;
        expect(authHdr).toBe("Bearer fresh-email-token");
        return new Response(
          JSON.stringify({
            ok: true,
            data: { url: "https://res.cloudinary.com/demo/image/upload/v1/test.jpg" },
          }),
          { status: 201, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ ok: false }), { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const onUploaded = vi.fn();
    const { container } = render(
      <LanguageProvider initialLocale="kn">
        <AuthProvider>
          <CloudinaryImageUpload folder="products" onUploaded={onUploaded} />
        </AuthProvider>
      </LanguageProvider>
    );

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "product.jpg", {
      type: "image/jpeg",
    });

    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [file] } });
    });

    await waitFor(() => {
      expect(onUploaded).toHaveBeenCalledWith(
        "https://res.cloudinary.com/demo/image/upload/v1/test.jpg"
      );
      expect(screen.getByText(dictionaries.kn.common.uploadSuccess)).toBeInTheDocument();
    });
    expect(uploadAttempt).toBe(2);
    expect(screen.queryByText(/Google/i)).toBeNull();
  });

  it("shows localized non-Google errors for guest 401, forbidden 403, cloudinary 403, and 413 oversized", async () => {
    const cases = [
      { status: 401, code: "UNAUTHENTICATED", expected: dictionaries.en.common.authRequired },
      { status: 403, code: "FORBIDDEN", expected: dictionaries.en.common.permissionDenied },
      { status: 502, code: "CLOUDINARY_PERMISSION_DENIED", expected: dictionaries.en.common.uploadFailed },
      { status: 413, code: "FILE_TOO_LARGE", expected: dictionaries.en.common.fileTooLarge },
    ];

    for (const c of cases) {
      cleanup();
      mockAuthState.currentUser = {
        uid: "u1",
        email: "u1@example.com",
        displayName: "U1",
        getIdToken: vi.fn(async () => "tok-1"),
      };
      vi.stubGlobal(
        "fetch",
        vi.fn(async (input: RequestInfo | URL) => {
          if (String(input).includes("/api/upload")) {
            return new Response(
              JSON.stringify({ ok: false, error: { code: c.code, message: "internal detail" } }),
              { status: c.status, headers: { "Content-Type": "application/json" } }
            );
          }
          return new Response(JSON.stringify({ ok: true, data: { user: { id: "u1", role: "customer", email: "u1@example.com", displayName: "U1", photoURL: "", preferredLanguage: "en", savedArtisanIds: [] } } }), { status: 200 });
        })
      );

      const { container } = render(
        <LanguageProvider initialLocale="en">
          <AuthProvider>
            <CloudinaryImageUpload folder="profiles" onUploaded={vi.fn()} />
          </AuthProvider>
        </LanguageProvider>
      );

      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      const file = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "pic.png", {
        type: "image/png",
      });
      await act(async () => {
        fireEvent.change(fileInput, { target: { files: [file] } });
      });

      await waitFor(() => {
        expect(screen.getByRole("alert")).toHaveTextContent(c.expected);
      });
      expect(screen.getByRole("alert").textContent).not.toMatch(/google/i);
      expect(screen.getByRole("alert").textContent).not.toMatch(/\.env|internal detail/i);
    }
  });
});
