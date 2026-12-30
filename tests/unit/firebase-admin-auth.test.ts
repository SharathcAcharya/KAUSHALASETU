import { describe, expect, it, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const SAMPLE_B64 = "MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC".repeat(4);

describe("Firebase Admin key normalization & 503 vs 401 separation", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.doUnmock("@/lib/auth/firebase-admin");
    vi.doUnmock("@/lib/db/mongodb");
    vi.doUnmock("@/lib/rate-limit");
  });

  it("normalizes single-escaped, double-escaped, quoted, trailing-comma, space-collapsed, and JSON-wrapped private keys", async () => {
    const { normalizePrivateKey } = await import("@/lib/auth/firebase-admin");

    const variants = [
      `-----BEGIN PRIVATE KEY-----\n${SAMPLE_B64}\n-----END PRIVATE KEY-----\n`,
      `"-----BEGIN PRIVATE KEY-----\\n${SAMPLE_B64}\\n-----END PRIVATE KEY-----\\n"`,
      `"-----BEGIN PRIVATE KEY-----\\\\n${SAMPLE_B64}\\\\n-----END PRIVATE KEY-----\\\\n",`,
      `-----BEGIN PRIVATE KEY----- ${SAMPLE_B64.slice(0, 60)} ${SAMPLE_B64.slice(60)} -----END PRIVATE KEY-----`,
      JSON.stringify({
        type: "service_account",
        private_key: `-----BEGIN PRIVATE KEY-----\n${SAMPLE_B64}\n-----END PRIVATE KEY-----\n`,
      }),
    ];

    for (const v of variants) {
      const normalized = normalizePrivateKey(v);
      expect(normalized.startsWith("-----BEGIN PRIVATE KEY-----\n")).toBe(true);
      expect(normalized.endsWith("\n-----END PRIVATE KEY-----\n")).toBe(true);
      expect(normalized).not.toContain("\\n");
      expect(normalized).not.toContain('"');
      expect(normalized.replace(/\n/g, "")).toContain(SAMPLE_B64);
    }
  });

  it("rejects malformed private keys with FIREBASE_ADMIN_PRIVATE_KEY_INVALID without leaking input", async () => {
    const { normalizePrivateKey, FirebaseAdminInitError } = await import(
      "@/lib/auth/firebase-admin"
    );

    const badSecret = "NOT_A_REAL_KEY_DO_NOT_LEAK_12345";
    try {
      normalizePrivateKey(badSecret);
      expect.fail("Expected normalizePrivateKey to throw");
    } catch (err) {
      expect(err).toBeInstanceOf(FirebaseAdminInitError);
      const initErr = err as InstanceType<typeof FirebaseAdminInitError>;
      expect(initErr.code).toBe("FIREBASE_ADMIN_PRIVATE_KEY_INVALID");
      expect(initErr.message).not.toContain(badSecret);
    }
  });

  it("returns HTTP 503 (never 401) from POST /api/auth/session when Firebase Admin fails to initialize", async () => {
    vi.doMock("@/lib/auth/firebase-admin", () => {
      class MockInitErr extends Error {
        code: string;
        constructor(code: string, message: string) {
          super(message);
          this.code = code;
        }
      }
      return {
        FirebaseAdminInitError: MockInitErr,
        isFirebaseAdminConfigured: () => true,
        getFirebaseAdminAuth: () => {
          throw new MockInitErr(
            "FIREBASE_ADMIN_PRIVATE_KEY_INVALID",
            "Firebase Admin private key could not be parsed."
          );
        },
        checkFirebaseAdminHealth: () => ({
          configured: true,
          initialized: false,
          projectIdConsistent: true,
          errorCode: "FIREBASE_ADMIN_PRIVATE_KEY_INVALID",
        }),
      };
    });
    vi.doMock("@/lib/db/mongodb", () => ({
      isDatabaseConfigured: () => true,
    }));
    vi.doMock("@/lib/rate-limit", () => ({
      checkDurableRateLimit: async () => ({ allowed: true }),
    }));

    const { POST } = await import("@/app/api/auth/session/route");
    const res = await POST(
      new NextRequest("http://localhost/api/auth/session", {
        method: "POST",
        headers: {
          Authorization: "Bearer valid.looking.token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      })
    );

    expect(res.status).toBe(503);
    const json = await res.json();
    expect(json.ok).toBe(false);
    expect(json.error.code).toBe("FIREBASE_ADMIN_PRIVATE_KEY_INVALID");
  });

  it("returns HTTP 503 (never 401) from verifyRequestAuth when Firebase Admin fails to initialize", async () => {
    vi.doMock("@/lib/auth/firebase-admin", () => {
      class MockInitErr extends Error {
        code: string;
        constructor(code: string, message: string) {
          super(message);
          this.code = code;
        }
      }
      return {
        FirebaseAdminInitError: MockInitErr,
        isFirebaseAdminConfigured: () => true,
        getFirebaseAdminAuth: () => {
          throw new MockInitErr(
            "FIREBASE_ADMIN_MODULE_LOAD_FAILED",
            "Firebase Admin SDK modules could not be loaded."
          );
        },
      };
    });
    vi.doMock("@/lib/db/mongodb", () => ({
      isDatabaseConfigured: () => true,
    }));

    const { verifyRequestAuth, AuthError } = await import("@/lib/auth/server");
    const req = new NextRequest("http://localhost/api/notifications", {
      headers: { Authorization: "Bearer valid.looking.token" },
    });

    await expect(verifyRequestAuth(req)).rejects.toSatisfy((err: unknown) => {
      return (
        err instanceof AuthError &&
        err.status === 503 &&
        err.code === "FIREBASE_ADMIN_MODULE_LOAD_FAILED"
      );
    });
  });

  it("reports FIREBASE_ADMIN_UNCONFIGURED and safe diagnostics without leaking secrets when env vars are missing", async () => {
    const prev = {
      pid: process.env.FIREBASE_ADMIN_PROJECT_ID,
      email: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
      key: process.env.FIREBASE_ADMIN_PRIVATE_KEY,
    };
    delete process.env.FIREBASE_ADMIN_PROJECT_ID;
    delete process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
    delete process.env.FIREBASE_ADMIN_PRIVATE_KEY;

    try {
      const { checkFirebaseAdminHealth } = await import("@/lib/auth/firebase-admin");
      const status = checkFirebaseAdminHealth();
      expect(status.configured).toBe(false);
      expect(status.initialized).toBe(false);
      expect(status.errorCode).toBe("FIREBASE_ADMIN_UNCONFIGURED");
      expect(status.diagnostics?.nodeVersion).toBe(process.version);
      expect(status.diagnostics?.hasPrivateKey).toBe(false);
    } finally {
      process.env.FIREBASE_ADMIN_PROJECT_ID = prev.pid;
      process.env.FIREBASE_ADMIN_CLIENT_EMAIL = prev.email;
      process.env.FIREBASE_ADMIN_PRIVATE_KEY = prev.key;
    }
  });

  it("enforces artisan ownership in requireArtisanOwnership (owner/admin allowed, non-owner 403)", async () => {
    const { ObjectId } = await import("mongodb");
    const ownerId = new ObjectId();
    const otherId = new ObjectId();
    const adminId = new ObjectId();
    const artisanId = new ObjectId();
    let currentUid = "uid-other";

    vi.doMock("@/lib/auth/firebase-admin", () => ({
      FirebaseAdminInitError: class extends Error {},
      isFirebaseAdminConfigured: () => true,
      getFirebaseAdminAuth: () => ({
        verifyIdToken: async () => ({
          uid: currentUid,
          email: `${currentUid}@test.local`,
        }),
      }),
    }));
    vi.doMock("@/lib/db/mongodb", () => ({
      isDatabaseConfigured: () => true,
    }));
    vi.doMock("@/lib/db/collections", () => ({
      getCollections: async () => ({
        users: {
          findOne: async ({ firebaseUid }: { firebaseUid: string }) => {
            if (firebaseUid === "uid-owner") return { _id: ownerId, firebaseUid, role: "artisan", isActive: true, email: "o@test.local" };
            if (firebaseUid === "uid-other") return { _id: otherId, firebaseUid, role: "artisan", isActive: true, email: "x@test.local" };
            if (firebaseUid === "uid-admin") return { _id: adminId, firebaseUid, role: "admin", isActive: true, email: "a@test.local" };
            return null;
          },
        },
        artisans: {
          findOne: async () => ({ _id: artisanId, userId: ownerId, name: "Owner Artisan" }),
        },
      }),
    }));

    const { requireArtisanOwnership, AuthError } = await import("@/lib/auth/server");

    // Non-owner artisan -> 403
    currentUid = "uid-other";
    await expect(
      requireArtisanOwnership(
        new NextRequest("http://localhost/api/artisans/x", {
          headers: { Authorization: "Bearer tok" },
        }),
        artisanId.toString()
      )
    ).rejects.toSatisfy((err: unknown) => err instanceof AuthError && err.status === 403);

    // Owner artisan -> resolves with auth & artisan
    currentUid = "uid-owner";
    const owned = await requireArtisanOwnership(
      new NextRequest("http://localhost/api/artisans/x", {
        headers: { Authorization: "Bearer tok" },
      }),
      artisanId.toString()
    );
    expect(owned.artisan._id.equals(artisanId)).toBe(true);

    // Admin -> resolves
    currentUid = "uid-admin";
    const asAdmin = await requireArtisanOwnership(
      new NextRequest("http://localhost/api/artisans/x", {
        headers: { Authorization: "Bearer tok" },
      }),
      artisanId.toString()
    );
    expect(asAdmin.auth.user.role).toBe("admin");
  });
});
