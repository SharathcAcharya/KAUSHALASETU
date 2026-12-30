import { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { apiError, apiOk } from "@/lib/utils";
import {
  ensureIndexes,
  getCollections,
  type EnquiryDoc,
} from "@/lib/db/collections";
import { isDatabaseConfigured } from "@/lib/db/mongodb";
import { AuthError, getOptionalAuth, verifyRequestAuth } from "@/lib/auth/server";
import { enquiryCreateSchema } from "@/lib/validators/schemas";
import { checkDurableRateLimit } from "@/lib/rate-limit";
import { createNotification } from "@/lib/notifications";

export async function GET(req: NextRequest) {
  try {
    const auth = await verifyRequestAuth(req);
    const cols = await getCollections();
    const filter: Record<string, unknown> = {};

    if (auth.user.role === "customer") {
      filter.customerId = auth.user._id;
    } else if (auth.user.role === "artisan") {
      const ownArtisan = await cols.artisans.findOne({ userId: auth.user._id });
      if (!ownArtisan?._id) {
        return apiOk({ enquiries: [] });
      }
      filter.artisanId = ownArtisan._id;
    } else if (auth.user.role === "coordinator") {
      const managed = await cols.artisans
        .find({ managedByCoordinatorId: auth.user._id })
        .project({ _id: 1 })
        .toArray();
      filter.artisanId = { $in: managed.map((m) => m._id) };
    }
    // admin sees all

    const enquiries = await cols.enquiries
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    const isCustomer = auth.user.role === "customer";

    return apiOk({
      enquiries: enquiries.map((e) => ({
        ...e,
        // Never leak internal artisan/coordinator notes to customers
        internalNotes: isCustomer ? [] : e.internalNotes || [],
        _id: e._id?.toString(),
        customerId: e.customerId?.toString(),
        artisanId: e.artisanId.toString(),
      })),
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("DATABASE_ERROR", "Failed to load enquiries.", 500);
  }
}

export async function POST(req: NextRequest) {
  // Durable rate limit for public enquiry submissions (10 per minute)
  const rl = await checkDurableRateLimit(req, "enquiry_create", 10, 60_000);
  if (!rl.allowed) {
    return apiError(
      "RATE_LIMITED",
      "Too many enquiry requests. Please wait a minute and try again.",
      429
    );
  }

  if (!isDatabaseConfigured()) {
    return apiError(
      "SERVICE_UNCONFIGURED",
      "Database is not configured yet. Please configure MongoDB Atlas in .env.local.",
      503
    );
  }

  try {
    const body = await req.json();
    const parsed = enquiryCreateSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Please fill in all required enquiry fields.",
        400,
        parsed.error.flatten()
      );
    }

    const data = parsed.data;
    if (!ObjectId.isValid(data.artisanId)) {
      return apiError("INVALID_ARTISAN", "Please select a valid artisan.", 400);
    }

    await ensureIndexes();
    const cols = await getCollections();
    const artisan = await cols.artisans.findOne({
      _id: new ObjectId(data.artisanId),
    });
    if (!artisan) {
      return apiError("ARTISAN_NOT_FOUND", "Selected artisan was not found.", 404);
    }

    const optionalAuth = await getOptionalAuth(req);
    const now = new Date();
    const tenMinutesAgo = new Date(now.getTime() - 10 * 60_000);

    const recentDuplicate = await cols.enquiries.findOne({
      artisanId: artisan._id!,
      contactDetails: data.contactDetails.trim(),
      requiredService: data.requiredService.trim(),
      description: data.description.trim(),
      createdAt: { $gte: tenMinutesAgo },
    });

    if (recentDuplicate) {
      return apiError(
        "DUPLICATE_ENQUIRY",
        "A matching enquiry was already submitted recently. Please wait a few minutes before submitting again.",
        409
      );
    }

    const referenceCode = `KS-ENQ-${Math.floor(10000 + Math.random() * 90000)}`;

    const doc: EnquiryDoc = {
      referenceCode,
      customerId: optionalAuth?.user._id,
      customerName: data.customerName,
      contactDetails: data.contactDetails,
      artisanId: artisan._id!,
      requiredService: data.requiredService,
      description: data.description,
      referenceImageUrl: data.referenceImageUrl || undefined,
      preferredLanguage: data.preferredLanguage,
      location: data.location,
      expectedTimeline: data.expectedTimeline || undefined,
      status: "new",
      internalNotes: [],
      voiceTranscriptUsed: data.voiceTranscriptUsed ?? false,
      isSample: false,
      createdAt: now,
      updatedAt: now,
    };

    const res = await cols.enquiries.insertOne(doc);

    // Notification for the artisan
    if (artisan.userId) {
      await createNotification({
        userId: artisan.userId,
        type: "new_enquiry",
        titleKn: "ಹೊಸ ಗ್ರಾಹಕರ ವಿಚಾರಣೆ",
        titleEn: "New Customer Enquiry",
        messageKn: `${data.customerName} ಅವರಿಂದ ${data.requiredService} ಕುರಿತು ಹೊಸ ವಿಚಾರಣೆ (${referenceCode}).`,
        messageEn: `New enquiry (${referenceCode}) from ${data.customerName} for ${data.requiredService}.`,
        link: "/dashboard/artisan",
      });
    }

    return apiOk(
      {
        enquiry: {
          ...doc,
          _id: res.insertedId.toString(),
          artisanId: doc.artisanId.toString(),
          customerId: doc.customerId?.toString(),
        },
      },
      201
    );
  } catch {
    return apiError("INTERNAL_ERROR", "Failed to submit enquiry.", 500);
  }
}
