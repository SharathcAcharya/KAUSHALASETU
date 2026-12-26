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

  constructor(code: FirebaseAdminErrorCode, message: string) {
    super(message);
    this.name = "FirebaseAdminInitError";
    this.code = code;
  }
}

export interface FirebaseAdminConfigStatus {
  configured: boolean;
  initialized: boolean;
  projectIdConsistent: boolean;
  errorCode?: FirebaseAdminErrorCode;
  diagnostics?: {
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
    body = cleaned
      .slice(cleaned.indexOf(beginMarker) + beginMarker.length, cleaned.indexOf(endMarker));
  } else if (cleaned.includes(rsaBegin) && cleaned.includes(rsaEnd)) {
    header = rsaBegin;
    footer = rsaEnd;
    body = cleaned
      .slice(cleaned.indexOf(rsaBegin) + rsaBegin.length, cleaned.indexOf(rsaEnd));
  }

  // Remove any accidental spaces/newlines/backslashes inside the base64 body and re-wrap per RFC 7468.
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
    const appMod = nodeRequire("firebase-admin/app") as typeof import("firebase-admin/app");
    const authMod = nodeRequire("firebase-admin/auth") as typeof import("firebase-admin/auth");
    return { appMod, authMod };
  } catch (subpathErr) {
    // Fallback to root firebase-admin entry if subpath exports fail in serverless packaging.
    try {
      const rootMod = nodeRequire("firebase-admin") as {
        apps: App[];
        initializeApp: typeof import("firebase-admin/app").initializeApp;
        credential: { cert: typeof import("firebase-admin/app").cert };
        auth: (app?: App) => Auth;
      };
      return {
        appMod: {
          getApps: () => rootMod.apps,
          initializeApp: rootMod.initializeApp,
          cert: rootMod.credential.cert,
        } as unknown as typeof import("firebase-admin/app"),
        authMod: {
          getAuth: (app?: App) => rootMod.auth(app),
        } as unknown as typeof import("firebase-admin/auth"),
      };
    } catch {
      console.error(
        "[FirebaseAdmin] Module load failed:",
        subpathErr instanceof Error ? subpathErr.message : "Unknown module error"
      );
      throw new FirebaseAdminInitError(
        "FIREBASE_ADMIN_MODULE_LOAD_FAILED",
        "Firebase Admin SDK modules could not be loaded."
      );
    }
  }
}

export function getFirebaseAdminAuth(): Auth {
  if (!isFirebaseAdminConfigured()) {
    throw new FirebaseAdminInitError(
      "FIREBASE_ADMIN_UNCONFIGURED",
      "Firebase Admin SDK credentials are not configured."
    );
  }

  const { appMod, authMod } = loadFirebaseAdminModules();

  if (!adminApp) {
    if (appMod.getApps().length > 0) {
      adminApp = appMod.getApps()[0];
    } else {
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
        });
      } catch (certErr) {
        const msg = certErr instanceof Error ? certErr.message : "Cert init failed";
        console.error("[FirebaseAdmin] Cert initialization error:", msg);
        const isKeyErr = /private key|pem|asn\.1|decoder|unsupported/i.test(msg);
        throw new FirebaseAdminInitError(
          isKeyErr
            ? "FIREBASE_ADMIN_PRIVATE_KEY_INVALID"
            : "FIREBASE_ADMIN_CERT_INIT_FAILED",
          isKeyErr
            ? "Firebase Admin private key could not be parsed."
            : "Firebase Admin certificate initialization failed."
        );
      }
    }
  }

  return authMod.getAuth(adminApp);
}

export function checkFirebaseAdminHealth(): FirebaseAdminConfigStatus {
  const projectId = cleanEnvValue(process.env.FIREBASE_ADMIN_PROJECT_ID);
  const clientEmail = cleanEnvValue(process.env.FIREBASE_ADMIN_CLIENT_EMAIL);
  const rawKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY || "";
  const configured = Boolean(projectId && clientEmail && rawKey.trim());
  const clientPid = cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);
  const projectIdConsistent = Boolean(clientPid && projectId && clientPid === projectId);

  const diagnostics = {
    hasBeginHeader: rawKey.includes("BEGIN PRIVATE KEY") || rawKey.includes("BEGIN RSA PRIVATE KEY"),
    hasEndHeader: rawKey.includes("END PRIVATE KEY") || rawKey.includes("END RSA PRIVATE KEY"),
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
    return { configured: true, initialized: true, projectIdConsistent };
  } catch (err) {
    const code: FirebaseAdminErrorCode =
      err instanceof FirebaseAdminInitError
        ? err.code
        : "FIREBASE_ADMIN_CERT_INIT_FAILED";
    const msg = err instanceof Error ? err.message : "Initialization failed";
    console.error("[FirebaseAdmin] Health initialization error:", code, msg);
    return {
      configured: true,
      initialized: false,
      projectIdConsistent,
      errorCode: code,
      diagnostics,
    };
  }
}
