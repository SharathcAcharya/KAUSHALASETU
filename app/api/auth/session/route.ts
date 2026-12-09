import { NextRequest } from "next/server";
import { apiError, apiOk } from "@/lib/utils";
import {
  getFirebaseAdminAuth,
  isFirebaseAdminConfigured,
} from "@/lib/auth/firebase-admin";
import { extractBearerToken, verifyRequestAuth, AuthError } from "@/lib/auth/server";
import { ensureIndexes, getCollections, type UserDoc } from "@/lib/db/collections";
import { isDatabaseConfigured } from "@/lib/db/mongodb";
import { isValidLocale } from "@/lib/i18n";

function sanitizeUser(user: UserDoc) {
  return {
    id: user._id?.toString() ?? "",
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL ?? "",
    role: user.role,
    preferredLanguage: user.preferredLanguage,
    savedArtisanIds: (user.savedArtisanIds ?? []).map((id) => id.toString()),
  };
}

export async function GET(req: NextRequest) {
  try {
    const auth = await verifyRequestAuth(req);
    return apiOk({ user: sanitizeUser(auth.user) });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("INTERNAL_ERROR", "Failed to verify session.", 500);
  }
}

export async function POST(req: NextRequest) {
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

  let decoded;
  try {
    decoded = await getFirebaseAdminAuth().verifyIdToken(token, true);
  } catch {
    return apiError("INVALID_TOKEN", "Invalid or expired Firebase ID token.", 401);
  }

  let body: { preferredLanguage?: string } = {};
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

    if (existing) {
      const updateFields: Partial<UserDoc> = {
        email: decoded.email ?? existing.email,
        displayName: decoded.name ?? existing.displayName,
        photoURL: decoded.picture ?? existing.photoURL,
        updatedAt: now,
      };
      if (isValidLocale(body.preferredLanguage)) {
        updateFields.preferredLanguage = body.preferredLanguage;
      }

      await cols.users.updateOne({ _id: existing._id }, { $set: updateFields });
      const updated = await cols.users.findOne({ _id: existing._id });
      return apiOk({ user: sanitizeUser(updated!) });
    }

    // New user always starts with safe default role: "customer"
    const newUser: UserDoc = {
      firebaseUid: decoded.uid,
      email: decoded.email ?? "",
      displayName: decoded.name ?? "KaushalaSetu User",
      photoURL: decoded.picture ?? "",
      role: "customer",
      preferredLanguage: isValidLocale(body.preferredLanguage)
        ? body.preferredLanguage
        : "kn",
      savedArtisanIds: [],
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const insertResult = await cols.users.insertOne(newUser);
    newUser._id = insertResult.insertedId;
    return apiOk({ user: sanitizeUser(newUser) }, 201);
  } catch {
    return apiError("DATABASE_ERROR", "Could not sync user session.", 500);
  }
}
