import { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { apiError, apiOk } from "@/lib/utils";
import { AuthError, verifyRequestAuth } from "@/lib/auth/server";
import { getCollections } from "@/lib/db/collections";
import { enquiryUpdateSchema } from "@/lib/validators/schemas";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyRequestAuth(req, ["artisan", "coordinator", "admin"]);
    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return apiError("INVALID_ID", "Invalid enquiry ID.", 400);
    }

    const cols = await getCollections();
    const enquiry = await cols.enquiries.findOne({ _id: new ObjectId(id) });
    if (!enquiry) {
      return apiError("NOT_FOUND", "Enquiry not found.", 404);
    }

    const artisan = await cols.artisans.findOne({ _id: enquiry.artisanId });
    const isOwnerArtisan = artisan?.userId.equals(auth.user._id);
    const isAssignedCoordinator =
      auth.user.role === "coordinator" &&
      artisan?.managedByCoordinatorId?.equals(auth.user._id);
    const isAdmin = auth.user.role === "admin";

    if (!isOwnerArtisan && !isAssignedCoordinator && !isAdmin) {
      return apiError("FORBIDDEN", "Not authorised to update this enquiry.", 403);
    }

    const body = await req.json();
    const parsed = enquiryUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid enquiry update.", 400);
    }

    const updateOp: Record<string, unknown> = {
      $set: {
        updatedAt: new Date(),
        ...(parsed.data.status ? { status: parsed.data.status } : {}),
      },
    };

    if (parsed.data.internalNote) {
      updateOp.$push = {
        internalNotes: {
          note: parsed.data.internalNote,
          authorId: auth.user._id,
          authorRole: auth.user.role,
          createdAt: new Date(),
        },
      };
    }

    await cols.enquiries.updateOne({ _id: enquiry._id }, updateOp);
    return apiOk({ updated: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("INTERNAL_ERROR", "Failed to update enquiry.", 500);
  }
}
