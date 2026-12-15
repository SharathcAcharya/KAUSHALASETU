import { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { apiError, apiOk } from "@/lib/utils";
import { getCollections, ensureIndexes, type ArtisanDoc } from "@/lib/db/collections";
import { isDatabaseConfigured } from "@/lib/db/mongodb";
import { SAMPLE_ARTISANS } from "@/lib/db/seed-data";
import { AuthError, getOptionalAuth, verifyRequestAuth } from "@/lib/auth/server";
import { sanitizeArtisanForViewer } from "@/lib/auth/privacy";
import { artisanUpsertSchema } from "@/lib/validators/schemas";
import { checkDurableRateLimit } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const category = (searchParams.get("category") || "").trim();
  const district = (searchParams.get("district") || "").trim();
  const service = (searchParams.get("service") || "").trim();
  const mine = searchParams.get("mine") === "true";
  const page = Math.max(1, Number(searchParams.get("page") || "1"));
  const limit = Math.min(24, Math.max(1, Number(searchParams.get("limit") || "12")));

  if (mine) {
    try {
      const auth = await verifyRequestAuth(req);
      const cols = await getCollections();
      const filter =
        auth.user.role === "admin"
          ? {}
          : auth.user.role === "coordinator"
          ? {
              $or: [
                { userId: auth.user._id },
                { managedByCoordinatorId: auth.user._id },
              ],
            }
          : { userId: auth.user._id };

      const artisans = await cols.artisans
        .find(filter)
        .sort({ updatedAt: -1 })
        .toArray();
      return apiOk({
        artisans: artisans.map((a) => ({ ...a, _id: a._id?.toString(), userId: a.userId.toString() })),
        total: artisans.length,
        page: 1,
        isFallback: false,
      });
    } catch (err) {
      if (err instanceof AuthError) {
        return apiError(err.code, err.message, err.status);
      }
      return apiError("INTERNAL_ERROR", "Failed to load artisan profile.", 500);
    }
  }

  if (!isDatabaseConfigured()) {
    const filtered = SAMPLE_ARTISANS.filter((a) => {
      if (category && !a.craftCategories.includes(category)) return false;
      if (district && a.district.toLowerCase() !== district.toLowerCase()) return false;
      if (service && !a.servicesOffered.includes(service as never)) return false;
      if (q) {
        const hay = `${a.name} ${a.nameKn ?? ""} ${a.location} ${a.district} ${a.skills.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).map((a, idx) => {
      const sanitized = sanitizeArtisanForViewer(a, null);
      return {
        ...sanitized,
        _id: `sample-artisan-${idx + 1}`,
        userId: a.userId.toString(),
      };
    });

    return apiOk({
      artisans: filtered,
      total: filtered.length,
      page: 1,
      isFallback: true,
    });
  }

  try {
    const viewer = await getOptionalAuth(req);
    const cols = await getCollections();
    const filter: Record<string, unknown> = {
      visibility: "public",
      approvalStatus: "approved",
    };

    if (category) filter.craftCategories = category;
    if (district) filter.district = district;
    if (service) filter.servicesOffered = service;
    if (q) {
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [
        { name: regex },
        { nameKn: regex },
        { location: regex },
        { district: regex },
        { skills: regex },
      ];
    }

    const total = await cols.artisans.countDocuments(filter);
    const artisans = await cols.artisans
      .find(filter)
      .sort({ isSample: 1, updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();

    return apiOk({
      artisans: artisans.map((a) => {
        const sanitized = sanitizeArtisanForViewer(a, viewer);
        return {
          ...sanitized,
          _id: sanitized._id?.toString(),
          userId: sanitized.userId.toString(),
        };
      }),
      total,
      page,
      isFallback: false,
    });
  } catch (err) {
    console.error("[API /artisans GET]", err instanceof Error ? err.message : "Error");
    return apiError("DATABASE_ERROR", "Failed to load artisans.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await verifyRequestAuth(req);
    const rl = await checkDurableRateLimit(
      req,
      "artisan_upsert",
      15,
      60_000,
      auth.user._id.toString()
    );
    if (!rl.allowed) {
      return apiError("RATE_LIMITED", "Too many requests. Please wait a minute.", 429);
    }
    const body = await req.json();
    const parsed = artisanUpsertSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Please check all required artisan profile fields.",
        400,
        parsed.error.flatten()
      );
    }

    await ensureIndexes();
    const cols = await getCollections();
    const now = new Date();
    const data = parsed.data;

    // Check if updating an existing profile (e.g. coordinator assisting or artisan editing)
    if (data.targetArtisanId && ObjectId.isValid(data.targetArtisanId)) {
      const targetId = new ObjectId(data.targetArtisanId);
      const existing = await cols.artisans.findOne({ _id: targetId });
      if (!existing) {
        return apiError("NOT_FOUND", "Artisan profile not found.", 404);
      }

      const isOwner = existing.userId.equals(auth.user._id);
      const isAssignedCoordinator =
        auth.user.role === "coordinator" &&
        existing.managedByCoordinatorId?.equals(auth.user._id);
      const isAdmin = auth.user.role === "admin";

      if (!isOwner && !isAssignedCoordinator && !isAdmin) {
        return apiError("FORBIDDEN", "Not authorised to edit this artisan profile.", 403);
      }

      await cols.artisans.updateOne(
        { _id: targetId },
        {
          $set: {
            name: data.name,
            nameKn: data.nameKn,
            profilePhoto: data.profilePhoto || "",
            location: data.location,
            district: data.district,
            state: data.state,
            preferredLanguage: data.preferredLanguage,
            yearsExperience: data.yearsExperience,
            craftCategories: data.craftCategories,
            skills: data.skills,
            servicesOffered: data.servicesOffered,
            bio: data.bio,
            bioKn: data.bioKn,
            portfolioPhotos: data.portfolioPhotos,
            contactPreferences: data.contactPreferences,
            availability: data.availability,
            visibility: data.visibility,
            updatedAt: now,
          },
        }
      );

      const updated = await cols.artisans.findOne({ _id: targetId });
      return apiOk({
        artisan: {
          ...updated,
          _id: updated?._id?.toString(),
          userId: updated?.userId.toString(),
        },
      });
    }

    // Create or update current user's own artisan profile
    const existingOwn = await cols.artisans.findOne({ userId: auth.user._id });
    if (existingOwn) {
      await cols.artisans.updateOne(
        { _id: existingOwn._id },
        {
          $set: {
            name: data.name,
            nameKn: data.nameKn,
            profilePhoto: data.profilePhoto || "",
            location: data.location,
            district: data.district,
            state: data.state,
            preferredLanguage: data.preferredLanguage,
            yearsExperience: data.yearsExperience,
            craftCategories: data.craftCategories,
            skills: data.skills,
            servicesOffered: data.servicesOffered,
            bio: data.bio,
            bioKn: data.bioKn,
            portfolioPhotos: data.portfolioPhotos,
            contactPreferences: data.contactPreferences,
            availability: data.availability,
            visibility: data.visibility,
            updatedAt: now,
          },
        }
      );
      const updated = await cols.artisans.findOne({ _id: existingOwn._id });
      return apiOk({
        artisan: {
          ...updated,
          _id: updated?._id?.toString(),
          userId: updated?.userId.toString(),
        },
      });
    }

    if (
      auth.user.role === "customer" &&
      data.confirmBecomeArtisan !== true
    ) {
      return apiError(
        "ONBOARDING_CONFIRMATION_REQUIRED",
        "Please complete the intentional artisan registration flow to create an artisan profile.",
        403
      );
    }

    const newArtisan: ArtisanDoc = {
      userId: auth.user._id,
      name: data.name,
      nameKn: data.nameKn,
      profilePhoto: data.profilePhoto || "",
      location: data.location,
      district: data.district,
      state: data.state,
      preferredLanguage: data.preferredLanguage,
      yearsExperience: data.yearsExperience,
      craftCategories: data.craftCategories,
      skills: data.skills,
      servicesOffered: data.servicesOffered,
      bio: data.bio,
      bioKn: data.bioKn,
      portfolioPhotos: data.portfolioPhotos,
      contactPreferences: data.contactPreferences,
      availability: data.availability,
      visibility: data.visibility,
      approvalStatus: auth.user.role === "admin" ? "approved" : "pending",
      isSample: false,
      createdAt: now,
      updatedAt: now,
    };

    const result = await cols.artisans.insertOne(newArtisan);

    // Sync user record: mark registrationCompleted, sync name/phone/location, and safely upgrade customer -> artisan
    const userUpdate: Record<string, unknown> = {
      registrationCompleted: true,
      location: data.location,
      updatedAt: now,
    };
    if (data.contactPreferences?.phone) {
      userUpdate.phone = data.contactPreferences.phone;
    }
    if (
      !auth.user.displayName ||
      auth.user.displayName === "KaushalaSetu User"
    ) {
      userUpdate.displayName = data.name;
    }
    if (auth.user.role === "customer") {
      userUpdate.role = "artisan";
    }

    await cols.users.updateOne({ _id: auth.user._id }, { $set: userUpdate });

    return apiOk(
      {
        artisan: {
          ...newArtisan,
          _id: result.insertedId.toString(),
          userId: newArtisan.userId.toString(),
        },
      },
      201
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error("[API /artisans POST]", err instanceof Error ? err.message : "Error");
    return apiError("INTERNAL_ERROR", "Failed to save artisan profile.", 500);
  }
}
