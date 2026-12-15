import { NextRequest } from "next/server";
import { apiError, apiOk } from "@/lib/utils";
import { AuthError, verifyRequestAuth } from "@/lib/auth/server";
import { getCollections } from "@/lib/db/collections";

export async function GET(req: NextRequest) {
  try {
    await verifyRequestAuth(req, ["admin"]);
    const cols = await getCollections();

    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").trim();
    const page = Math.max(1, Number(searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || "50")));

    const userFilter: Record<string, unknown> = {};
    const artisanFilter: Record<string, unknown> = {};
    if (q) {
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      userFilter.$or = [{ displayName: regex }, { email: regex }, { location: regex }];
      artisanFilter.$or = [
        { name: regex },
        { nameKn: regex },
        { location: regex },
        { district: regex },
        { skills: regex },
      ];
    }

    const [
      totalUsers,
      totalArtisans,
      pendingArtisans,
      publicHeritageCount,
      pendingHeritageCount,
      totalEnquiries,
      totalOrders,
      totalProducts,
      users,
      allArtisans,
      pendingArtisanDocs,
      pendingHeritageDocs,
      recentEnquiries,
      recentProducts,
      coordinatorUsers,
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
      cols.products.countDocuments({ isActive: true }),
      cols.users
        .find(userFilter, { projection: { firebaseUid: 0 } })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),
      cols.artisans
        .find(artisanFilter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),
      cols.artisans.find({ approvalStatus: "pending" }).sort({ createdAt: -1 }).limit(30).toArray(),
      cols.heritageDesigns
        .find({ approvalStatus: "pending_review", isArchived: false })
        .limit(30)
        .toArray(),
      cols.enquiries.find().sort({ createdAt: -1 }).limit(30).toArray(),
      cols.products.find({ isActive: true }).sort({ createdAt: -1 }).limit(30).toArray(),
      cols.users
        .find({ role: "coordinator" }, { projection: { displayName: 1, email: 1 } })
        .sort({ displayName: 1 })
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
        totalProducts,
      },
      users: users.map((u) => ({
        ...u,
        _id: u._id?.toString(),
        savedArtisanIds: (u.savedArtisanIds ?? []).map((s) => s.toString()),
      })),
      artisans: allArtisans.map((a) => ({
        ...a,
        _id: a._id?.toString(),
        userId: a.userId.toString(),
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
      enquiries: recentEnquiries.map((e) => ({
        ...e,
        _id: e._id?.toString(),
        artisanId: e.artisanId.toString(),
      })),
      products: recentProducts.map((p) => ({
        ...p,
        _id: p._id?.toString(),
        artisanId: p.artisanId.toString(),
      })),
      coordinators: coordinatorUsers.map((u) => ({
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
