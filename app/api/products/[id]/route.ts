import { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { apiError, apiOk } from "@/lib/utils";
import { AuthError, verifyRequestAuth } from "@/lib/auth/server";
import { getCollections } from "@/lib/db/collections";
import { productCreateSchema } from "@/lib/validators/schemas";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyRequestAuth(req, ["artisan", "coordinator", "admin"]);
    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return apiError("INVALID_ID", "Invalid product ID.", 400);
    }

    const body = await req.json();
    const parsed = productCreateSchema.partial().safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Please check the updated product fields.",
        400,
        parsed.error.flatten()
      );
    }

    const cols = await getCollections();
    const product = await cols.products.findOne({ _id: new ObjectId(id), isActive: true });
    if (!product) {
      return apiError("NOT_FOUND", "Product not found.", 404);
    }

    const artisan = await cols.artisans.findOne({ _id: product.artisanId });
    const isOwner = artisan?.userId.equals(auth.user._id);
    const isAdmin = auth.user.role === "admin";
    const isAssignedCoordinator =
      auth.user.role === "coordinator" &&
      artisan?.managedByCoordinatorId?.equals(auth.user._id);

    if (!isOwner && !isAdmin && !isAssignedCoordinator) {
      return apiError("FORBIDDEN", "Not authorised to edit this product.", 403);
    }

    const updateFields: Record<string, unknown> = { updatedAt: new Date() };
    if (parsed.data.name !== undefined) updateFields.name = parsed.data.name;
    if (parsed.data.nameKn !== undefined) updateFields.nameKn = parsed.data.nameKn || undefined;
    if (parsed.data.craftCategory !== undefined) {
      updateFields.craftCategory = parsed.data.craftCategory;
    }
    if (parsed.data.description !== undefined) {
      updateFields.description = parsed.data.description;
    }
    if (parsed.data.images !== undefined) updateFields.images = parsed.data.images;
    if (parsed.data.materialDetails !== undefined) {
      updateFields.materialDetails = parsed.data.materialDetails || undefined;
    }
    if (parsed.data.priceNote !== undefined) {
      updateFields.priceNote = parsed.data.priceNote || undefined;
    }
    if (parsed.data.isCustomisable !== undefined) {
      updateFields.isCustomisable = parsed.data.isCustomisable;
    }

    await cols.products.updateOne({ _id: product._id }, { $set: updateFields });
    const updated = await cols.products.findOne({ _id: product._id });
    return apiOk({
      product: {
        ...updated,
        _id: updated?._id?.toString(),
        artisanId: updated?.artisanId.toString(),
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("INTERNAL_ERROR", "Failed to update product.", 500);
  }
}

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
