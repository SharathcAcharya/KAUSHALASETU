import { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { apiError, apiOk } from "@/lib/utils";
import { AuthError, verifyRequestAuth } from "@/lib/auth/server";
import { getCollections } from "@/lib/db/collections";
import { orderUpdateSchema } from "@/lib/validators/schemas";
import { createNotification } from "@/lib/notifications";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyRequestAuth(req, ["artisan", "coordinator", "admin"]);
    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return apiError("INVALID_ID", "Invalid order ID.", 400);
    }

    const cols = await getCollections();
    const order = await cols.orders.findOne({ _id: new ObjectId(id) });
    if (!order) {
      return apiError("NOT_FOUND", "Order not found.", 404);
    }

    const artisan = await cols.artisans.findOne({ _id: order.artisanId });
    const isOwner = artisan?.userId.equals(auth.user._id);
    const isAssignedCoordinator =
      auth.user.role === "coordinator" &&
      artisan?.managedByCoordinatorId?.equals(auth.user._id);
    const isAdmin = auth.user.role === "admin";

    if (!isOwner && !isAssignedCoordinator && !isAdmin) {
      return apiError("FORBIDDEN", "Not authorised to update this order.", 403);
    }

    const body = await req.json();
    const parsed = orderUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid order update.", 400);
    }

    await cols.orders.updateOne(
      { _id: order._id },
      { $set: { ...parsed.data, updatedAt: new Date() } }
    );

    if (parsed.data.status && order.customerId) {
      await createNotification({
        userId: order.customerId,
        type: "order_status",
        titleKn: "ಆರ್ಡರ್ ಸ್ಥಿತಿ ನವೀಕರಣ",
        titleEn: "Order Status Updated",
        messageKn: `ನಿಮ್ಮ ಆರ್ಡರ್ (${order.orderNumber}) ಸ್ಥಿತಿ ನವೀಕರಿಸಲಾಗಿದೆ: ${parsed.data.status}`,
        messageEn: `Your order (${order.orderNumber}) status is now: ${parsed.data.status}.`,
        link: "/dashboard/customer",
      });
    }

    return apiOk({ updated: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("INTERNAL_ERROR", "Failed to update order.", 500);
  }
}
