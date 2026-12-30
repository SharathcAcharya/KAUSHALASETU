import { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import {
  FirebaseAdminInitError,
  getFirebaseAdminAuth,
  isFirebaseAdminConfigured,
} from "./firebase-admin";
import {
  getCollections,
  type ArtisanDoc,
  type UserDoc,
  type UserRole,
} from "@/lib/db/collections";
import { isDatabaseConfigured } from "@/lib/db/mongodb";

export interface AuthenticatedUser {
  user: UserDoc & { _id: NonNullable<UserDoc["_id"]> };
  firebaseUid: string;
  email: string;
}

export class AuthError extends Error {
  status: number;
  code: string;

  constructor(code: string, message: string, status = 401) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export function extractBearerToken(req: NextRequest): string | null {
  const authHeader = req.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

export async function verifyRequestAuth(
  req: NextRequest,
  allowedRoles?: UserRole[]
): Promise<AuthenticatedUser> {
  if (!isFirebaseAdminConfigured() || !isDatabaseConfigured()) {
    throw new AuthError(
      "SERVICE_UNCONFIGURED",
      "Authentication or database service is not configured yet.",
      503
    );
  }

  const token = extractBearerToken(req);
  if (!token) {
    throw new AuthError("UNAUTHENTICATED", "Missing authentication token.", 401);
  }

  let adminAuth;
  try {
    adminAuth = getFirebaseAdminAuth();
  } catch (initErr) {
    const code =
      initErr instanceof FirebaseAdminInitError
        ? initErr.code
        : "FIREBASE_ADMIN_INIT_FAILED";
    console.error("[Auth] Firebase Admin unavailable:", code);
    throw new AuthError(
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
      "[Auth] Firebase token verification failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    throw new AuthError("INVALID_TOKEN", "Session expired or invalid token.", 401);
  }

  const cols = await getCollections();
  const user = await cols.users.findOne({ firebaseUid: decoded.uid });

  if (!user || !user._id) {
    throw new AuthError(
      "USER_NOT_FOUND",
      "User account record not found. Please sign in again.",
      401
    );
  }

  if (!user.isActive) {
    throw new AuthError("ACCOUNT_DISABLED", "This account is deactivated.", 403);
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw new AuthError(
      "FORBIDDEN",
      "You do not have permission to perform this action.",
      403
    );
  }

  return {
    user: user as UserDoc & { _id: NonNullable<UserDoc["_id"]> },
    firebaseUid: decoded.uid,
    email: decoded.email || user.email,
  };
}

export async function getOptionalAuth(
  req: NextRequest
): Promise<AuthenticatedUser | null> {
  try {
    const token = extractBearerToken(req);
    if (!token) return null;
    return await verifyRequestAuth(req);
  } catch {
    return null;
  }
}

export const getAuthenticatedUser = getOptionalAuth;

export async function requireAuthentication(
  req: NextRequest
): Promise<AuthenticatedUser> {
  return verifyRequestAuth(req);
}

export async function requireRole(
  req: NextRequest,
  allowedRoles: UserRole[]
): Promise<AuthenticatedUser> {
  return verifyRequestAuth(req, allowedRoles);
}

export async function requireArtisanOwnership(
  req: NextRequest,
  artisanId: string
): Promise<{
  auth: AuthenticatedUser;
  artisan: ArtisanDoc & { _id: NonNullable<ArtisanDoc["_id"]> };
}> {
  const auth = await requireRole(req, ["artisan", "coordinator", "admin"]);
  if (!ObjectId.isValid(artisanId)) {
    throw new AuthError("INVALID_ID", "Invalid artisan ID.", 400);
  }

  const cols = await getCollections();
  const artisan = await cols.artisans.findOne({ _id: new ObjectId(artisanId) });
  if (!artisan || !artisan._id) {
    throw new AuthError("NOT_FOUND", "Artisan profile not found.", 404);
  }

  const isOwner = artisan.userId.equals(auth.user._id);
  const isAssignedCoordinator =
    auth.user.role === "coordinator" &&
    artisan.managedByCoordinatorId?.equals(auth.user._id);
  const isAdmin = auth.user.role === "admin";

  if (!isOwner && !isAssignedCoordinator && !isAdmin) {
    throw new AuthError(
      "FORBIDDEN",
      "You are not authorised to modify this artisan record.",
      403
    );
  }

  return {
    auth,
    artisan: artisan as ArtisanDoc & { _id: NonNullable<ArtisanDoc["_id"]> },
  };
}
