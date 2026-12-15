import { NextRequest } from "next/server";
import { apiError, apiOk } from "@/lib/utils";
import { AuthError, verifyRequestAuth } from "@/lib/auth/server";
import { getCollections } from "@/lib/db/collections";
import { customerRegisterSchema } from "@/lib/validators/schemas";
import { checkDurableRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const auth = await verifyRequestAuth(req);
    const rl = await checkDurableRateLimit(
      req,
      "register_customer",
      15,
      60_000,
      auth.user._id.toString()
    );
    if (!rl.allowed) {
      return apiError("RATE_LIMITED", "Too many requests. Please wait a minute.", 429);
    }
    const body = await req.json();
    const parsed = customerRegisterSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Please fill in all required customer registration fields.",
        400,
        parsed.error.flatten()
      );
    }

    const cols = await getCollections();
    const now = new Date();

    // Never trust a role from the frontend; preserve existing role (new users already default to "customer")
    await cols.users.updateOne(
      { _id: auth.user._id },
      {
        $set: {
          displayName: parsed.data.displayName,
          phone: parsed.data.phone,
          location: parsed.data.location,
          accountType: parsed.data.accountType,
          preferredLanguage: parsed.data.preferredLanguage,
          registrationCompleted: true,
          updatedAt: now,
        },
      }
    );

    const updated = await cols.users.findOne({ _id: auth.user._id });
    return apiOk({
      user: {
        id: updated?._id?.toString() ?? "",
        email: updated?.email ?? "",
        displayName: updated?.displayName ?? "",
        role: updated?.role ?? "customer",
        accountType: updated?.accountType ?? "customer",
        preferredLanguage: updated?.preferredLanguage ?? "kn",
        phone: updated?.phone ?? "",
        location: updated?.location ?? "",
        registrationCompleted: Boolean(updated?.registrationCompleted),
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("INTERNAL_ERROR", "Failed to complete customer registration.", 500);
  }
}
