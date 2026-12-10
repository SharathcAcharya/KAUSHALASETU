import { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { apiError, apiOk } from "@/lib/utils";
import { ensureIndexes, getCollections, type OrderDoc } from "@/lib/db/collections";
import { AuthError, verifyRequestAuth } from "@/lib/auth/server";
import { orderCreateSchema } from "@/lib/validators/schemas";

export async function GET(req: NextRequest) {
  try {
    const auth = await verifyRequestAuth(req);
    const cols = await getCollections();
    const filter: Record<string, unknown> = {};

    if (auth.user.role === "customer") {
      filter.customerId = auth.user._id;
    } else if (auth.user.role === "artisan") {
      const ownArtisan = await cols.artisans.findOne({ userId: auth.user._id });
      if (!ownArtisan?._id) return apiOk({ orders: [] });
      filter.artisanId = ownArtisan._id;
    } else if (auth.user.role === "coordinator") {
      const managed = await cols.artisans
        .find({ managedByCoordinatorId: auth.user._id })
        .project({ _id: 1 })
        .toArray();
      filter.artisanId = { $in: managed.map((m) => m._id) };
    }

    const orders = await cols.orders
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    return apiOk({
      orders: orders.map((o) => ({
        ...o,
        _id: o._id?.toString(),
        artisanId: o.artisanId.toString(),
        customerId: o.customerId?.toString(),
        enquiryId: o.enquiryId?.toString(),
      })),
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("DATABASE_ERROR", "Failed to load orders.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await verifyRequestAuth(req, ["artisan", "coordinator", "admin"]);
    const body = await req.json();
    const parsed = orderCreateSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Please fill in all required order fields.",
        400,
        parsed.error.flatten()
      );
    }

    const data = parsed.data;
    if (!ObjectId.isValid(data.artisanId)) {
      return apiError("INVALID_ARTISAN", "Invalid artisan ID.", 400);
    }

    await ensureIndexes();
    const cols = await getCollections();
    const artisan = await cols.artisans.findOne({
      _id: new ObjectId(data.artisanId),
    });
    if (!artisan) {
      return apiError("NOT_FOUND", "Artisan not found.", 404);
    }

    const isOwner = artisan.userId.equals(auth.user._id);
    const isAssignedCoordinator =
      auth.user.role === "coordinator" &&
      artisan.managedByCoordinatorId?.equals(auth.user._id);
    const isAdmin = auth.user.role === "admin";

    if (!isOwner && !isAssignedCoordinator && !isAdmin) {
      return apiError("FORBIDDEN", "Not authorised to create orders for this artisan.", 403);
    }

    if (auth.user.role === "artisan" && artisan.approvalStatus !== "approved") {
      return apiError(
        "ARTISAN_NOT_APPROVED",
        "Your artisan profile must be approved by an administrator before creating confirmed orders.",
        403
      );
    }

    const now = new Date();
    const orderNumber = `KS-ORD-${now.getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const doc: OrderDoc = {
      orderNumber,
      enquiryId:
        data.enquiryId && ObjectId.isValid(data.enquiryId)
          ? new ObjectId(data.enquiryId)
          : undefined,
      customerId:
        data.customerId && ObjectId.isValid(data.customerId)
          ? new ObjectId(data.customerId)
          : undefined,
      customerName: data.customerName,
      artisanId: artisan._id!,
      workDescription: data.workDescription,
      referenceImages: data.referenceImages,
      agreedPrice: data.agreedPrice,
      makingCharges: data.makingCharges,
      materialDetails: data.materialDetails,
      expectedCompletionDate: data.expectedCompletionDate,
      status: "confirmed",
      deliveryNotes: data.deliveryNotes,
      isSample: false,
      createdAt: now,
      updatedAt: now,
    };

    const res = await cols.orders.insertOne(doc);
    return apiOk(
      {
        order: {
          ...doc,
          _id: res.insertedId.toString(),
          artisanId: doc.artisanId.toString(),
        },
      },
      201
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("INTERNAL_ERROR", "Failed to create order.", 500);
  }
}
