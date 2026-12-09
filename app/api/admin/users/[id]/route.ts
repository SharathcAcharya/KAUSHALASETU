import { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { apiError, apiOk } from "@/lib/utils";
import { AuthError, verifyRequestAuth } from "@/lib/auth/server";
import { getCollections } from "@/lib/db/collections";
import { adminRoleUpdateSchema } from "@/lib/validators/schemas";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyRequestAuth(req, ["admin"]);
    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return apiError("INVALID_ID", "Invalid user ID.", 400);
    }

    const body = await req.json();
    const parsed = adminRoleUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid role.", 400);
    }

    const targetId = new ObjectId(id);
    if (targetId.equals(auth.user._id) && parsed.data.role !== "admin") {
      return apiError(
        "SELF_DEMOTION_BLOCKED",
        "Administrators cannot remove their own admin role.",
        400
      );
    }

    const cols = await getCollections();
    const res = await cols.users.updateOne(
      { _id: targetId },
      { $set: { role: parsed.data.role, updatedAt: new Date() } }
    );

    if (res.matchedCount === 0) {
      return apiError("NOT_FOUND", "User not found.", 404);
    }

    return apiOk({ updated: true, role: parsed.data.role });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("INTERNAL_ERROR", "Failed to update user role.", 500);
  }
}
