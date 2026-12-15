import { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { apiError, apiOk } from "@/lib/utils";
import { AuthError, verifyRequestAuth } from "@/lib/auth/server";
import { getCollections } from "@/lib/db/collections";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyRequestAuth(req);
    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return apiError("INVALID_ID", "Invalid notification ID.", 400);
    }

    const cols = await getCollections();
    const res = await cols.notifications.updateOne(
      { _id: new ObjectId(id), userId: auth.user._id },
      { $set: { isRead: true } }
    );

    if (res.matchedCount === 0) {
      return apiError("NOT_FOUND", "Notification not found.", 404);
    }

    return apiOk({ updated: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error("[API /notifications/[id] PATCH]", err instanceof Error ? err.message : "Error");
    return apiError("INTERNAL_ERROR", "Failed to update notification.", 500);
  }
}
