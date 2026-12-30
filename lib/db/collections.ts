import type { Collection, ObjectId } from "mongodb";
import { getDb } from "./mongodb";
import type { Locale } from "@/lib/i18n";

export type UserRole = "customer" | "artisan" | "coordinator" | "admin";
export type AvailabilityStatus = "available" | "busy" | "unavailable";
export type ApprovalStatus = "pending" | "approved" | "rejected";
export type HeritageApprovalStatus = "draft" | "pending_review" | "approved";
export type EnquiryStatus =
  | "new"
  | "viewed"
  | "contacted"
  | "discussion"
  | "confirmed"
  | "completed"
  | "cancelled";
export type OrderStatus =
  | "confirmed"
  | "in_progress"
  | "awaiting_confirmation"
  | "ready"
  | "delivered"
  | "cancelled";
export type ServiceType =
  | "new_creation"
  | "custom"
  | "repair"
  | "traditional"
  | "modern"
  | "other";

export interface UserDoc {
  _id?: ObjectId;
  firebaseUid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  accountType?: "customer" | "retailer";
  preferredLanguage: Locale;
  phone?: string;
  location?: string;
  district?: string;
  state?: string;
  registrationCompleted?: boolean;
  savedArtisanIds: ObjectId[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ArtisanDoc {
  _id?: ObjectId;
  userId: ObjectId;
  name: string;
  nameKn?: string;
  profilePhoto?: string;
  location: string;
  district: string;
  state: string;
  preferredLanguage: Locale;
  yearsExperience: number;
  craftCategories: string[];
  skills: string[];
  servicesOffered: ServiceType[];
  bio: string;
  bioKn?: string;
  portfolioPhotos: { url: string; caption?: string }[];
  contactPreferences: {
    phone?: string;
    whatsapp?: string;
    preferredMethod: "phone" | "whatsapp" | "platform";
  };
  availability: AvailabilityStatus;
  visibility: "public" | "private";
  approvalStatus: ApprovalStatus;
  managedByCoordinatorId?: ObjectId;
  isSample?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CraftCategoryDoc {
  _id?: ObjectId;
  slug: string;
  nameKn: string;
  nameEn: string;
  nameTcy?: string;
  descriptionKn: string;
  descriptionEn: string;
  icon: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ServiceDoc {
  _id?: ObjectId;
  artisanId: ObjectId;
  categorySlug: string;
  titleKn: string;
  titleEn: string;
  serviceType: ServiceType;
  descriptionKn?: string;
  descriptionEn?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface HeritageAuditEntry {
  action: "created" | "edited" | "marked_redacted" | "submitted_for_review" | "approved" | "rejected" | "archived";
  actorId: ObjectId;
  actorRole: UserRole;
  note?: string;
  at: Date;
}

export interface HeritageDesignDoc {
  _id?: ObjectId;
  designCode: string;
  artisanId?: ObjectId;
  createdBy: ObjectId;
  title: string;
  titleKn?: string;
  craftCategory: string;
  description: string;
  photos: { url: string; caption?: string; isRedacted?: boolean }[];
  attribution: string;
  approximateYear?: string;
  notebookReference?: string;
  materialsOrDetails?: string;
  tags: string[];
  visibility: "private" | "public";
  approvalStatus: HeritageApprovalStatus;
  containsSensitiveInfo: boolean;
  redactionNotes?: string;
  adminFeedback?: string;
  auditTrail?: HeritageAuditEntry[];
  isArchived: boolean;
  isSample?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface EnquiryDoc {
  _id?: ObjectId;
  referenceCode: string;
  customerId?: ObjectId;
  customerName: string;
  contactDetails: string;
  artisanId: ObjectId;
  requiredService: string;
  description: string;
  referenceImageUrl?: string;
  preferredLanguage: Locale;
  location: string;
  expectedTimeline?: string;
  status: EnquiryStatus;
  internalNotes: {
    note: string;
    authorId: ObjectId;
    authorRole: UserRole;
    createdAt: Date;
  }[];
  voiceTranscriptUsed?: boolean;
  isSample?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderDoc {
  _id?: ObjectId;
  orderNumber: string;
  enquiryId?: ObjectId;
  customerId?: ObjectId;
  customerName: string;
  artisanId: ObjectId;
  workDescription: string;
  referenceImages: string[];
  agreedPrice?: string;
  makingCharges?: string;
  materialDetails?: string;
  expectedCompletionDate?: string;
  status: OrderStatus;
  deliveryNotes?: string;
  isSample?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReviewDoc {
  _id?: ObjectId;
  artisanId: ObjectId;
  customerId: ObjectId;
  orderId?: ObjectId;
  rating: number;
  comment: string;
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductDoc {
  _id?: ObjectId;
  artisanId: ObjectId;
  name: string;
  nameKn?: string;
  craftCategory: string;
  description: string;
  images: string[];
  materialDetails?: string;
  priceNote?: string;
  isCustomisable: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotificationDoc {
  _id?: ObjectId;
  userId: ObjectId;
  type: string;
  titleKn: string;
  titleEn: string;
  messageKn: string;
  messageEn: string;
  link?: string;
  isRead: boolean;
  createdAt: Date;
}

export interface RateLimitDoc {
  _id?: ObjectId;
  key: string;
  count: number;
  expireAt: Date;
  createdAt: Date;
}

export async function getCollections() {
  const db = await getDb();
  return {
    users: db.collection<UserDoc>("users"),
    artisans: db.collection<ArtisanDoc>("artisans"),
    craftCategories: db.collection<CraftCategoryDoc>("craftCategories"),
    services: db.collection<ServiceDoc>("services"),
    heritageDesigns: db.collection<HeritageDesignDoc>("heritageDesigns"),
    enquiries: db.collection<EnquiryDoc>("enquiries"),
    orders: db.collection<OrderDoc>("orders"),
    reviews: db.collection<ReviewDoc>("reviews"),
    products: db.collection<ProductDoc>("products"),
    notifications: db.collection<NotificationDoc>("notifications"),
    rateLimits: db.collection<RateLimitDoc>("rateLimits"),
  };
}

let indexesInitialized = false;

export async function ensureIndexes(): Promise<void> {
  if (indexesInitialized) return;
  const cols = await getCollections();

  await Promise.all([
    cols.users.createIndex({ firebaseUid: 1 }, { unique: true }),
    cols.users.createIndex({ email: 1 }),
    cols.artisans.createIndex({ userId: 1 }),
    cols.artisans.createIndex({ managedByCoordinatorId: 1 }),
    cols.artisans.createIndex({ district: 1, visibility: 1, approvalStatus: 1 }),
    cols.artisans.createIndex({ craftCategories: 1 }),
    cols.artisans.createIndex({ name: "text", nameKn: "text", skills: "text", location: "text" }),
    cols.craftCategories.createIndex({ slug: 1 }, { unique: true }),
    cols.heritageDesigns.createIndex({ designCode: 1 }, { unique: true }),
    cols.heritageDesigns.createIndex({ visibility: 1, approvalStatus: 1, isArchived: 1 }),
    cols.heritageDesigns.createIndex({ createdBy: 1, isArchived: 1 }),
    cols.heritageDesigns.createIndex({ tags: 1 }),
    cols.enquiries.createIndex({ artisanId: 1, status: 1, createdAt: -1 }),
    cols.enquiries.createIndex({ artisanId: 1, contactDetails: 1, createdAt: -1 }),
    cols.enquiries.createIndex({ customerId: 1, createdAt: -1 }),
    cols.orders.createIndex({ orderNumber: 1 }, { unique: true }),
    cols.orders.createIndex({ artisanId: 1, status: 1 }),
    cols.orders.createIndex({ customerId: 1, createdAt: -1 }),
    cols.orders.createIndex({ enquiryId: 1 }),
    cols.services.createIndex({ artisanId: 1, categorySlug: 1, isActive: 1 }),
    cols.products.createIndex({ artisanId: 1, isActive: 1, createdAt: -1 }),
    cols.reviews.createIndex({ artisanId: 1, createdAt: -1 }),
    cols.notifications.createIndex({ userId: 1, isRead: 1, createdAt: -1 }),
    cols.rateLimits.createIndex({ key: 1 }, { unique: true }),
    cols.rateLimits.createIndex({ expireAt: 1 }, { expireAfterSeconds: 0 }),
  ]);

  indexesInitialized = true;
}

export type CollectionMap = Awaited<ReturnType<typeof getCollections>>;
export type { Collection };
