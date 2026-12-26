import { createRequire } from "node:module";
import type { App } from "firebase-admin/app";
import type { Auth } from "firebase-admin/auth";

export type FirebaseAdminErrorCode =
  | "FIREBASE_ADMIN_UNCONFIGURED"
  | "FIREBASE_ADMIN_MODULE_LOAD_FAILED"
  | "FIREBASE_ADMIN_PRIVATE_KEY_INVALID"
  | "FIREBASE_ADMIN_CERT_INIT_FAILED";

export class FirebaseAdminInitError extends Error {
  code: FirebaseAdminErrorCode;
  detailCode?: string;

  constructor(code: FirebaseAdminErrorCode, message: string, detailCode?: string) {
    super(message);
    this.name = "FirebaseAdminInitError";
    this.code = code;
    this.detailCode = detailCode;
  }
}

export interface FirebaseAdminConfigStatus {
  configured: boolean;
  initialized: boolean;
  projectIdConsistent: boolean;
  errorCode?: FirebaseAdminErrorCode;
  detailCode?: string;
  diagnostics?: {
    nodeVersion: string;
    hasBeginHeader: boolean;
    hasEndHeader: boolean;
    hasProjectId: boolean;
    hasClientEmail: boolean;
    hasPrivateKey: boolean;
  };
}

function cleanEnvValue(value: string | undefined): string {
  if (!value) return "";
  let cleaned = value.trim();
  while (
    cleaned.length >= 2 &&
    ((cleaned.startsWith('"') && cleaned.endsWith('"')) ||
      (cleaned.startsWith("'") && cleaned.endsWith("'")))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned;
}

function sanitizeNodeErrorCode(err: unknown): string | undefined {
  const msg = err instanceof Error ? err.message : "";
  if (/SlowBuffer|reading 'prototype'/i.test(msg)) return "SLOW_BUFFER_MISSING";
  if (/ERR_REQUIRE_ESM/i.test(msg)) return "ERR_REQUIRE_ESM";
  if (/Cannot find module|MODULE_NOT_FOUND/i.test(msg)) return "MODULE_NOT_FOUND";
  if (/Failed to load external module/i.test(msg)) return "EXTERNAL_MODULE_LOAD_ERROR";

  const raw =
    err && typeof err === "object" && "code" in err
      ? String((err as { code: unknown }).code)
      : err instanceof Error
      ? err.name
      : undefined;
  if (!raw) return undefined;
  return /^[A-Za-z0-9_.-]{1,48}$/.test(raw) ? raw : undefined;
}

export function isFirebaseAdminConfigured(): boolean {
  return Boolean(
    cleanEnvValue(process.env.FIREBASE_ADMIN_PROJECT_ID) &&
      cleanEnvValue(process.env.FIREBASE_ADMIN_CLIENT_EMAIL) &&
      cleanEnvValue(process.env.FIREBASE_ADMIN_PRIVATE_KEY)
  );
}

let adminApp: App | null = null;
const nodeRequire = createRequire(import.meta.url);

export function normalizePrivateKey(rawKey: string): string {
  let cleaned = rawKey.trim();

  // Handle full service-account JSON accidentally pasted into the key env var.
  if (cleaned.startsWith("{") && cleaned.endsWith("}")) {
    try {
      const parsed = JSON.parse(cleaned) as { private_key?: unknown };
      if (typeof parsed.private_key === "string" && parsed.private_key.trim()) {
        cleaned = parsed.private_key.trim();
      }
    } catch {
      // Fall through to standard PEM normalization
    }
  }

  // Strip trailing comma (common when copying a line from JSON) and wrapping quotes.
  cleaned = cleaned.replace(/,\s*$/, "");
  cleaned = cleanEnvValue(cleaned).replace(/,\s*$/, "");
  cleaned = cleanEnvValue(cleaned);

  // Normalize double-escaped (\\n) and single-escaped (\n) newlines and CRLF.
  cleaned = cleaned
    .replace(/\\\\r\\\\n/g, "\n")
    .replace(/\\\\n/g, "\n")
    .replace(/\\\\r/g, "\n")
    .replace(/\\r\\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\n")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n");

  const beginMarker = "-----BEGIN PRIVATE KEY-----";
  const endMarker = "-----END PRIVATE KEY-----";
  const rsaBegin = "-----BEGIN RSA PRIVATE KEY-----";
  const rsaEnd = "-----END RSA PRIVATE KEY-----";

  let header = beginMarker;
  let footer = endMarker;
  let body = cleaned;

  if (cleaned.includes(beginMarker) && cleaned.includes(endMarker)) {
    body = cleaned.slice(
      cleaned.indexOf(beginMarker) + beginMarker.length,
      cleaned.indexOf(endMarker)
    );
  } else if (cleaned.includes(rsaBegin) && cleaned.includes(rsaEnd)) {
    header = rsaBegin;
    footer = rsaEnd;
    body = cleaned.slice(
      cleaned.indexOf(rsaBegin) + rsaBegin.length,
      cleaned.indexOf(rsaEnd)
    );
  }

  // Remove accidental whitespace/backslashes inside the base64 body and re-wrap per RFC 7468.
  const base64Body = body.replace(/\s+/g, "").replace(/\\+/g, "");
  if (base64Body.length < 100 || !/^[A-Za-z0-9+/=]+$/.test(base64Body)) {
    throw new FirebaseAdminInitError(
      "FIREBASE_ADMIN_PRIVATE_KEY_INVALID",
      "Firebase Admin private key format is invalid."
    );
  }

  const lines = base64Body.match(/.{1,64}/g) ?? [];
  return `${header}\n${lines.join("\n")}\n${footer}\n`;
}

function loadFirebaseAdminModules(): {
  appMod: typeof import("firebase-admin/app");
  authMod: typeof import("firebase-admin/auth");
} {
  try {
    // Lazy CJS subpath loading keeps cold-start errors inside route handlers
    // (returning structured JSON instead of crashing the function at import time).
    // Requires Node.js >= 22 because firebase-admin@14 -> jwks-rsa -> jose@6 (ESM).
    const appMod = nodeRequire("firebase-admin/app") as typeof import("firebase-admin/app");
    const authMod = nodeRequire("firebase-admin/auth") as typeof import("firebase-admin/auth");
    return { appMod, authMod };
  } catch (err) {
    const detailCode = sanitizeNodeErrorCode(err);
    console.error(
      "[FirebaseAdmin] Module load failed:",
      detailCode || "UNKNOWN",
      process.version
    );
    throw new FirebaseAdminInitError(
      "FIREBASE_ADMIN_MODULE_LOAD_FAILED",
      "Firebase Admin SDK modules could not be loaded.",
      detailCode
    );
  }
}

export function getFirebaseAdminApp(): App {
  if (!isFirebaseAdminConfigured()) {
    throw new FirebaseAdminInitError(
      "FIREBASE_ADMIN_UNCONFIGURED",
      "Firebase Admin SDK credentials are not configured."
    );
  }

  const { appMod } = loadFirebaseAdminModules();

  if (adminApp) {
    return adminApp;
  }

  if (appMod.getApps().length > 0) {
    adminApp = appMod.getApp();
    return adminApp;
  }

  const projectId = cleanEnvValue(process.env.FIREBASE_ADMIN_PROJECT_ID);
  const clientEmail = cleanEnvValue(process.env.FIREBASE_ADMIN_CLIENT_EMAIL);
  const privateKey = normalizePrivateKey(process.env.FIREBASE_ADMIN_PRIVATE_KEY!);

  try {
    adminApp = appMod.initializeApp({
      credential: appMod.cert({
        projectId,
        clientEmail,
        privateKey,
      }),
      projectId,
    });
    return adminApp;
  } catch (certErr) {
    const msg = certErr instanceof Error ? certErr.message : "Cert init failed";
    const detailCode = sanitizeNodeErrorCode(certErr);
    console.error("[FirebaseAdmin] Cert initialization error:", detailCode || "UNKNOWN");
    const isKeyErr = /private key|pem|asn\.1|decoder|unsupported/i.test(msg);
    throw new FirebaseAdminInitError(
      isKeyErr
        ? "FIREBASE_ADMIN_PRIVATE_KEY_INVALID"
        : "FIREBASE_ADMIN_CERT_INIT_FAILED",
      isKeyErr
        ? "Firebase Admin private key could not be parsed."
        : "Firebase Admin certificate initialization failed.",
      detailCode
    );
  }
}

export function getFirebaseAdminAuth(): Auth {
  const app = getFirebaseAdminApp();
  const { authMod } = loadFirebaseAdminModules();
  return authMod.getAuth(app);
}

export function checkFirebaseAdminHealth(): FirebaseAdminConfigStatus {
  const projectId = cleanEnvValue(process.env.FIREBASE_ADMIN_PROJECT_ID);
  const clientEmail = cleanEnvValue(process.env.FIREBASE_ADMIN_CLIENT_EMAIL);
  const rawKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY || "";
  const configured = Boolean(projectId && clientEmail && rawKey.trim());
  const clientPid = cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);
  const projectIdConsistent = Boolean(clientPid && projectId && clientPid === projectId);

  const diagnostics = {
    nodeVersion: process.version,
    hasBeginHeader:
      rawKey.includes("BEGIN PRIVATE KEY") || rawKey.includes("BEGIN RSA PRIVATE KEY"),
    hasEndHeader:
      rawKey.includes("END PRIVATE KEY") || rawKey.includes("END RSA PRIVATE KEY"),
    hasProjectId: Boolean(projectId),
    hasClientEmail: Boolean(clientEmail),
    hasPrivateKey: Boolean(rawKey.trim()),
  };

  if (!configured) {
    return {
      configured: false,
      initialized: false,
      projectIdConsistent,
      errorCode: "FIREBASE_ADMIN_UNCONFIGURED",
      diagnostics,
    };
  }

  try {
    getFirebaseAdminAuth();
    return {
      configured: true,
      initialized: true,
      projectIdConsistent,
      diagnostics: { ...diagnostics },
    };
  } catch (err) {
    const code: FirebaseAdminErrorCode =
      err instanceof FirebaseAdminInitError
        ? err.code
        : "FIREBASE_ADMIN_CERT_INIT_FAILED";
    const detailCode =
      err instanceof FirebaseAdminInitError ? err.detailCode : sanitizeNodeErrorCode(err);
    console.error("[FirebaseAdmin] Health initialization error:", code, detailCode || "");
    return {
      configured: true,
      initialized: false,
      projectIdConsistent,
      errorCode: code,
      ...(detailCode ? { detailCode } : {}),
      diagnostics,
    };
  }
}
