import { createRequire } from "node:module";
import type { App } from "firebase-admin/app";
import type { Auth } from "firebase-admin/auth";

export interface FirebaseAdminConfigStatus {
  configured: boolean;
  initialized: boolean;
  projectIdConsistent: boolean;
  errorCode?: string;
}

export function isFirebaseAdminConfigured(): boolean {
  return Boolean(
    process.env.FIREBASE_ADMIN_PROJECT_ID?.trim() &&
      process.env.FIREBASE_ADMIN_CLIENT_EMAIL?.trim() &&
      process.env.FIREBASE_ADMIN_PRIVATE_KEY?.trim()
  );
}

let adminApp: App | null = null;
const nodeRequire = createRequire(import.meta.url);

function normalizePrivateKey(rawKey: string): string {
  const cleaned = rawKey
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\\n/g, "\n");
  if (cleaned.includes("-----BEGIN PRIVATE KEY-----")) {
    return cleaned;
  }
  return `-----BEGIN PRIVATE KEY-----\n${cleaned}\n-----END PRIVATE KEY-----\n`;
}

function loadFirebaseAdminModules(): {
  appMod: typeof import("firebase-admin/app");
  authMod: typeof import("firebase-admin/auth");
} {
  // Prefer CJS require so Vercel/Node resolves firebase-admin subpaths cleanly
  // without async hashed ESM symlink lookups inside serverless bundles.
  const appMod = nodeRequire("firebase-admin/app") as typeof import("firebase-admin/app");
  const authMod = nodeRequire("firebase-admin/auth") as typeof import("firebase-admin/auth");
  return { appMod, authMod };
}

export function getFirebaseAdminAuth(): Auth {
  if (!isFirebaseAdminConfigured()) {
    throw new Error("Firebase Admin SDK credentials are not configured.");
  }

  const { appMod, authMod } = loadFirebaseAdminModules();

  if (!adminApp) {
    if (appMod.getApps().length > 0) {
      adminApp = appMod.getApps()[0];
    } else {
      const privateKey = normalizePrivateKey(
        process.env.FIREBASE_ADMIN_PRIVATE_KEY!
      );
      adminApp = appMod.initializeApp({
        credential: appMod.cert({
          projectId: process.env.FIREBASE_ADMIN_PROJECT_ID!.trim(),
          clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL!.trim(),
          privateKey,
        }),
      });
    }
  }

  return authMod.getAuth(adminApp);
}

export function checkFirebaseAdminHealth(): FirebaseAdminConfigStatus {
  const configured = isFirebaseAdminConfigured();
  const clientPid = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  const adminPid = process.env.FIREBASE_ADMIN_PROJECT_ID?.trim();
  const projectIdConsistent = Boolean(clientPid && adminPid && clientPid === adminPid);

  if (!configured) {
    return { configured: false, initialized: false, projectIdConsistent };
  }

  try {
    getFirebaseAdminAuth();
    return { configured: true, initialized: true, projectIdConsistent };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Initialization failed";
    console.error("[FirebaseAdmin] Health initialization error:", msg);
    return {
      configured: true,
      initialized: false,
      projectIdConsistent,
      errorCode: "FIREBASE_ADMIN_INIT_FAILED",
    };
  }
}
