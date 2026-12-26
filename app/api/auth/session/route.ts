import { NextRequest } from "next/server";
import { apiError, apiOk } from "@/lib/utils";
import {
  FirebaseAdminInitError,
  getFirebaseAdminAuth,
  isFirebaseAdminConfigured,
} from "@/lib/auth/firebase-admin";
import { extractBearerToken, verifyRequestAuth, AuthError } from "@/lib/auth/server";
import { ensureIndexes, getCollections, type UserDoc } from "@/lib/db/collections";
import { isDatabaseConfigured } from "@/lib/db/mongodb";
import { isValidLocale } from "@/lib/i18n";
import { checkDurableRateLimit } from "@/lib/rate-limit";

async function buildSessionUser(user: UserDoc) {
  let artisanOnboardingCompleted = false;
  let artisanApprovalStatus: string | null = null;

  if (user._id) {
    const cols = await getCollections();
    const artisan = await cols.artisans.findOne(
      { userId: user._id },
      { projection: { approvalStatus: 1 } }
    );
    if (artisan) {
      artisanOnboardingCompleted = true;
      artisanApprovalStatus = artisan.approvalStatus;
    }
  }

  return {
    id: user._id?.toString() ?? "",
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL ?? "",
    role: user.role,
    accountType: user.accountType ?? "customer",
    preferredLanguage: user.preferredLanguage,
    phone: user.phone ?? "",
    location: user.location ?? "",
    registrationCompleted: Boolean(user.registrationCompleted),
    artisanOnboardingCompleted,
    artisanApprovalStatus,
    savedArtisanIds: (user.savedArtisanIds ?? []).map((id) => id.toString()),
  };
}

export async function GET(req: NextRequest) {
  try {
    const auth = await verifyRequestAuth(req);
    return apiOk({ user: await buildSessionUser(auth.user) });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("INTERNAL_ERROR", "Failed to verify session.", 500);
  }
}

export async function POST(req: NextRequest) {
  const rl = await checkDurableRateLimit(req, "auth_session", 30, 60_000);
  if (!rl.allowed) {
    return apiError(
      "RATE_LIMITED",
      "Too many authentication attempts. Please wait a minute and try again.",
      429
    );
  }

  if (!isFirebaseAdminConfigured() || !isDatabaseConfigured()) {
    return apiError(
      "SERVICE_UNCONFIGURED",
      "Firebase Admin or MongoDB Atlas is not configured yet.",
      503
    );
  }

  const token = extractBearerToken(req);
  if (!token) {
    return apiError("UNAUTHENTICATED", "Missing Firebase ID token.", 401);
  }

  let adminAuth;
  try {
    adminAuth = getFirebaseAdminAuth();
  } catch (initErr) {
    const code =
      initErr instanceof FirebaseAdminInitError
        ? initErr.code
        : "FIREBASE_ADMIN_INIT_FAILED";
    console.error("[API /auth/session POST] Firebase Admin unavailable:", code);
    return apiError(
      code,
      "Authentication service is temporarily unavailable.",
      503
    );
  }

  let decoded;
  try {
    decoded = await adminAuth.verifyIdToken(token, true);
  } catch (err) {
    console.warn(
      "[API /auth/session POST] Token verify failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return apiError("INVALID_TOKEN", "Invalid or expired Firebase ID token.", 401);
  }

  let body: { preferredLanguage?: string; displayName?: string } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  try {
    await ensureIndexes();
    const cols = await getCollections();
    const now = new Date();
    const existing = await cols.users.findOne({ firebaseUid: decoded.uid });

    const requestedName =
      typeof body.displayName === "string" && body.displayName.trim().length >= 2
        ? body.displayName.trim().slice(0, 120)
        : undefined;

    if (existing) {
      // Never overwrite an existing user's role during login
      const updateFields: Partial<UserDoc> = {
        email: decoded.email ?? existing.email,
        displayName:
          existing.displayName && existing.displayName !== "KaushalaSetu User"
            ? existing.displayName
            : requestedName || decoded.name || existing.displayName || "KaushalaSetu User",
        photoURL: decoded.picture ?? existing.photoURL,
        updatedAt: now,
      };
      if (isValidLocale(body.preferredLanguage)) {
        updateFields.preferredLanguage = body.preferredLanguage;
      }

      await cols.users.updateOne({ _id: existing._id }, { $set: updateFields });
      const updated = await cols.users.findOne({ _id: existing._id });
      return apiOk({ user: await buildSessionUser(updated!) });
    }

    // New user always starts with safe default role: "customer"
    const newUser: UserDoc = {
      firebaseUid: decoded.uid,
      email: decoded.email ?? "",
      displayName: requestedName || decoded.name || "KaushalaSetu User",
      photoURL: decoded.picture ?? "",
      role: "customer",
      preferredLanguage: isValidLocale(body.preferredLanguage)
        ? body.preferredLanguage
        : "kn",
      registrationCompleted: false,
      savedArtisanIds: [],
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    try {
      const insertResult = await cols.users.insertOne(newUser);
      newUser._id = insertResult.insertedId;
      return apiOk({ user: await buildSessionUser(newUser) }, 201);
    } catch (insertErr: unknown) {
      const mongoCode = (insertErr as { code?: number })?.code;
      if (mongoCode === 11000) {
        // Concurrent session sync for the same Firebase UID (e.g. email/password signup).
        const raced = await cols.users.findOne({ firebaseUid: decoded.uid });
        if (raced) {
          return apiOk({ user: await buildSessionUser(raced) });
        }
      }
      throw insertErr;
    }
  } catch (err) {
    console.error("[API /auth/session POST]", err instanceof Error ? err.message : "Error");
    return apiError("DATABASE_ERROR", "Could not sync user session.", 500);
  }
}
