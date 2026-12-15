import type { ArtisanDoc, HeritageDesignDoc } from "@/lib/db/collections";
import type { AuthenticatedUser } from "@/lib/auth/server";

/**
 * Redacts private artisan contact details in public API responses according
 * to the artisan's explicit contactPreferences.preferredMethod.
 */
export function sanitizeArtisanForViewer<T extends Pick<ArtisanDoc, "userId" | "managedByCoordinatorId" | "contactPreferences">>(
  artisan: T,
  viewer: AuthenticatedUser | null
): T {
  const isPrivileged =
    viewer !== null &&
    (viewer.user.role === "admin" ||
      artisan.userId.equals(viewer.user._id) ||
      (viewer.user.role === "coordinator" &&
        artisan.managedByCoordinatorId?.equals(viewer.user._id)));

  if (isPrivileged) {
    return artisan;
  }

  const prefs = artisan.contactPreferences || { preferredMethod: "platform" as const };
  if (prefs.preferredMethod === "platform") {
    return {
      ...artisan,
      contactPreferences: {
        preferredMethod: "platform",
      },
    };
  }

  if (prefs.preferredMethod === "phone") {
    return {
      ...artisan,
      contactPreferences: {
        preferredMethod: "phone",
        ...(prefs.phone ? { phone: prefs.phone } : {}),
      },
    };
  }

  if (prefs.preferredMethod === "whatsapp") {
    return {
      ...artisan,
      contactPreferences: {
        preferredMethod: "whatsapp",
        ...(prefs.whatsapp ? { whatsapp: prefs.whatsapp } : {}),
      },
    };
  }

  return artisan;
}

/**
 * Checks whether an authenticated user has coordinator/owner/admin permission
 * over a non-public Heritage Vault record. Coordinators may only access records
 * they created or belonging to artisans assigned to them (`managedByCoordinatorId`).
 */
export function canAccessManagedHeritage(
  doc: Pick<HeritageDesignDoc, "createdBy" | "artisanId">,
  viewer: AuthenticatedUser,
  managedArtisanIds: Set<string>
): boolean {
  if (viewer.user.role === "admin") return true;
  if (doc.createdBy.equals(viewer.user._id)) return true;
  if (
    viewer.user.role === "coordinator" &&
    doc.artisanId &&
    managedArtisanIds.has(doc.artisanId.toString())
  ) {
    return true;
  }
  return false;
}
