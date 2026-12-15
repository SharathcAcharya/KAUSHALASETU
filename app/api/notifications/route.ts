import { NextRequest } from "next/server";
import { apiError, apiOk } from "@/lib/utils";
import { AuthError, verifyRequestAuth } from "@/lib/auth/server";
import { getCollections } from "@/lib/db/collections";

export async function GET(req: NextRequest) {
  try {
    const auth = await verifyRequestAuth(req);
    const cols = await getCollections();

    const items = await cols.notifications
      .find({ userId: auth.user._id })
      .sort({ createdAt: -1 })
      .limit(30)
      .toArray();

    const unreadCount = await cols.notifications.countDocuments({
      userId: auth.user._id,
      isRead: false,
    });

    return apiOk({
      notifications: items.map((n) => ({
        ...n,
        _id: n._id?.toString(),
        userId: n.userId.toString(),
      })),
      unreadCount,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error("[API /notifications GET]", err instanceof Error ? err.message : "Error");
    return apiError("DATABASE_ERROR", "Failed to load notifications.", 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await verifyRequestAuth(req);
    const cols = await getCollections();

    await cols.notifications.updateMany(
      { userId: auth.user._id, isRead: false },
      { $set: { isRead: true } }
    );

    return apiOk({ markedAllRead: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error("[API /notifications PATCH]", err instanceof Error ? err.message : "Error");
    return apiError("INTERNAL_ERROR", "Failed to update notifications.", 500);
  }
}
