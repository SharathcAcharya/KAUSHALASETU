import { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { apiError, apiOk } from "@/lib/utils";
import { AuthError, verifyRequestAuth } from "@/lib/auth/server";
import { getCollections } from "@/lib/db/collections";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyRequestAuth(req);
    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return apiError("INVALID_ID", "Invalid artisan ID.", 400);
    }

    const targetId = new ObjectId(id);
    const cols = await getCollections();
    const alreadySaved = (auth.user.savedArtisanIds ?? []).some((s) =>
      s.equals(targetId)
    );

    if (alreadySaved) {
      await cols.users.updateOne(
        { _id: auth.user._id },
        { $pull: { savedArtisanIds: targetId }, $set: { updatedAt: new Date() } }
      );
    } else {
      await cols.users.updateOne(
        { _id: auth.user._id },
        { $addToSet: { savedArtisanIds: targetId }, $set: { updatedAt: new Date() } }
      );
    }

    return apiOk({ saved: !alreadySaved });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("INTERNAL_ERROR", "Failed to update saved artisans.", 500);
  }
}
