import { NextRequest } from "next/server";
import { apiError, apiOk } from "@/lib/utils";
import { AuthError, verifyRequestAuth } from "@/lib/auth/server";
import { getCollections } from "@/lib/db/collections";

export async function GET(req: NextRequest) {
  try {
    await verifyRequestAuth(req, ["admin"]);
    const cols = await getCollections();

    const [
      totalUsers,
      totalArtisans,
      pendingArtisans,
      publicHeritageCount,
      pendingHeritageCount,
      totalEnquiries,
      totalOrders,
      users,
      pendingArtisanDocs,
      pendingHeritageDocs,
    ] = await Promise.all([
      cols.users.countDocuments(),
      cols.artisans.countDocuments(),
      cols.artisans.countDocuments({ approvalStatus: "pending" }),
      cols.heritageDesigns.countDocuments({
        visibility: "public",
        approvalStatus: "approved",
        isArchived: false,
      }),
      cols.heritageDesigns.countDocuments({
        approvalStatus: "pending_review",
        isArchived: false,
      }),
      cols.enquiries.countDocuments(),
      cols.orders.countDocuments(),
      cols.users
        .find({}, { projection: { firebaseUid: 0 } })
        .sort({ createdAt: -1 })
        .limit(50)
        .toArray(),
      cols.artisans.find({ approvalStatus: "pending" }).limit(20).toArray(),
      cols.heritageDesigns
        .find({ approvalStatus: "pending_review", isArchived: false })
        .limit(20)
        .toArray(),
    ]);

    return apiOk({
      stats: {
        totalUsers,
        totalArtisans,
        pendingApprovals: pendingArtisans + pendingHeritageCount,
        publicHeritageCount,
        totalEnquiries,
        totalOrders,
      },
      users: users.map((u) => ({
        ...u,
        _id: u._id?.toString(),
        savedArtisanIds: (u.savedArtisanIds ?? []).map((s) => s.toString()),
      })),
      pendingArtisans: pendingArtisanDocs.map((a) => ({
        ...a,
        _id: a._id?.toString(),
        userId: a.userId.toString(),
      })),
      pendingHeritage: pendingHeritageDocs.map((h) => ({
        ...h,
        _id: h._id?.toString(),
        createdBy: h.createdBy.toString(),
      })),
      coordinators: users
        .filter((u) => u.role === "coordinator")
        .map((u) => ({
          _id: u._id?.toString(),
          displayName: u.displayName,
          email: u.email,
        })),
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("DATABASE_ERROR", "Failed to load admin statistics.", 500);
  }
}
