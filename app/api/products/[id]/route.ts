import { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { apiError, apiOk } from "@/lib/utils";
import { AuthError, verifyRequestAuth } from "@/lib/auth/server";
import { getCollections } from "@/lib/db/collections";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyRequestAuth(req, ["artisan", "coordinator", "admin"]);
    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return apiError("INVALID_ID", "Invalid product ID.", 400);
    }

    const cols = await getCollections();
    const product = await cols.products.findOne({ _id: new ObjectId(id) });
    if (!product) {
      return apiError("NOT_FOUND", "Product not found.", 404);
    }

    const artisan = await cols.artisans.findOne({ _id: product.artisanId });
    const isOwner = artisan?.userId.equals(auth.user._id);
    const isAdmin = auth.user.role === "admin";
    if (!isOwner && !isAdmin) {
      return apiError("FORBIDDEN", "Not authorised to remove this product.", 403);
    }

    await cols.products.updateOne(
      { _id: product._id },
      { $set: { isActive: false, updatedAt: new Date() } }
    );
    return apiOk({ deleted: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("INTERNAL_ERROR", "Failed to remove product.", 500);
  }
}
