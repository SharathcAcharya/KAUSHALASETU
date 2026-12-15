import { z } from "zod";

export const localeSchema = z.enum(["kn", "en", "tcy"]);
export const serviceTypeSchema = z.enum([
  "new_creation",
  "custom",
  "repair",
  "traditional",
  "modern",
  "other",
]);

export const artisanUpsertSchema = z.object({
  name: z.string().trim().min(2).max(120),
  nameKn: z.string().trim().max(120).optional(),
  profilePhoto: z.string().url().optional().or(z.literal("")),
  location: z.string().trim().min(2).max(120),
  district: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80).default("Karnataka"),
  preferredLanguage: localeSchema.default("kn"),
  yearsExperience: z.coerce.number().int().min(0).max(90),
  craftCategories: z.array(z.string().trim().min(1)).min(1),
  skills: z.array(z.string().trim().min(1).max(100)).min(1),
  servicesOffered: z.array(serviceTypeSchema).min(1),
  bio: z.string().trim().min(10).max(2000),
  bioKn: z.string().trim().max(2000).optional(),
  portfolioPhotos: z
    .array(
      z.object({
        url: z.string().url(),
        caption: z.string().max(200).optional(),
      })
    )
    .max(20)
    .default([]),
  contactPreferences: z
    .object({
      phone: z.string().trim().max(30).optional(),
      whatsapp: z.string().trim().max(30).optional(),
      preferredMethod: z.enum(["phone", "whatsapp", "platform"]).default("platform"),
    })
    .default({ preferredMethod: "platform" }),
  availability: z.enum(["available", "busy", "unavailable"]).default("available"),
  visibility: z.enum(["public", "private"]).default("public"),
  targetArtisanId: z.string().optional(),
  confirmBecomeArtisan: z.boolean().optional(),
});

export const heritageCreateSchema = z.object({
  title: z.string().trim().min(2).max(160),
  titleKn: z.string().trim().max(160).optional(),
  craftCategory: z.string().trim().min(2).max(80),
  description: z.string().trim().min(5).max(3000),
  photos: z
    .array(
      z.object({
        url: z.string().url(),
        caption: z.string().max(200).optional(),
        isRedacted: z.boolean().optional(),
      })
    )
    .max(12)
    .default([]),
  attribution: z.string().trim().min(2).max(160),
  approximateYear: z.string().trim().max(40).optional(),
  notebookReference: z.string().trim().max(160).optional(),
  materialsOrDetails: z.string().trim().max(1000).optional(),
  tags: z.array(z.string().trim().min(1).max(50)).max(20).default([]),
  // Privacy-first: defaults to private and flagged for review
  visibility: z.enum(["private", "public"]).default("private"),
  containsSensitiveInfo: z.boolean().default(true),
  redactionNotes: z.string().trim().max(500).optional(),
  artisanId: z.string().optional(),
  submitForReview: z.boolean().optional(),
});

export const enquiryCreateSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  contactDetails: z.string().trim().min(5).max(120),
  artisanId: z.string().trim().min(1),
  requiredService: z.string().trim().min(2).max(160),
  description: z.string().trim().min(5).max(3000),
  referenceImageUrl: z.string().url().optional().or(z.literal("")),
  preferredLanguage: localeSchema.default("kn"),
  location: z.string().trim().min(2).max(120),
  expectedTimeline: z.string().trim().max(120).optional(),
  voiceTranscriptUsed: z.boolean().optional(),
});

export const enquiryUpdateSchema = z.object({
  status: z
    .enum([
      "new",
      "viewed",
      "contacted",
      "discussion",
      "confirmed",
      "completed",
      "cancelled",
    ])
    .optional(),
  internalNote: z.string().trim().min(1).max(1000).optional(),
});

export const orderCreateSchema = z.object({
  enquiryId: z.string().optional(),
  customerId: z.string().optional(),
  customerName: z.string().trim().min(2).max(120),
  artisanId: z.string().trim().min(1),
  workDescription: z.string().trim().min(5).max(2000),
  referenceImages: z.array(z.string().url()).max(10).default([]),
  agreedPrice: z.string().trim().max(80).optional(),
  makingCharges: z.string().trim().max(80).optional(),
  materialDetails: z.string().trim().max(500).optional(),
  expectedCompletionDate: z.string().trim().max(60).optional(),
  deliveryNotes: z.string().trim().max(500).optional(),
});

export const orderUpdateSchema = z.object({
  status: z
    .enum([
      "confirmed",
      "in_progress",
      "awaiting_confirmation",
      "ready",
      "delivered",
      "cancelled",
    ])
    .optional(),
  agreedPrice: z.string().trim().max(80).optional(),
  makingCharges: z.string().trim().max(80).optional(),
  materialDetails: z.string().trim().max(500).optional(),
  expectedCompletionDate: z.string().trim().max(60).optional(),
  deliveryNotes: z.string().trim().max(500).optional(),
});

export const adminRoleUpdateSchema = z.object({
  role: z.enum(["customer", "artisan", "coordinator", "admin"]),
});

export const customerRegisterSchema = z.object({
  displayName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(25),
  location: z.string().trim().min(2).max(120),
  accountType: z.enum(["customer", "retailer"]).default("customer"),
  preferredLanguage: localeSchema.default("kn"),
});

export const productCreateSchema = z.object({
  name: z.string().trim().min(2).max(140),
  nameKn: z.string().trim().max(140).optional(),
  craftCategory: z.string().trim().min(2).max(80),
  description: z.string().trim().min(5).max(2000),
  images: z.array(z.string().url()).max(8).default([]),
  materialDetails: z.string().trim().max(300).optional(),
  priceNote: z.string().trim().max(120).optional(),
  isCustomisable: z.boolean().default(true),
});
