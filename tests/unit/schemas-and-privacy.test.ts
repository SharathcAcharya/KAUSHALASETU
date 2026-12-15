import { describe, expect, it } from "vitest";
import { ObjectId } from "mongodb";
import {
  artisanUpsertSchema,
  heritageCreateSchema,
  orderCreateSchema,
} from "@/lib/validators/schemas";
import {
  canAccessManagedHeritage,
  sanitizeArtisanForViewer,
} from "@/lib/auth/privacy";
import type { AuthenticatedUser } from "@/lib/auth/server";

function mockAuthUser(id: ObjectId, role: "customer" | "artisan" | "coordinator" | "admin"): AuthenticatedUser {
  return {
    firebaseUid: `uid-${id.toString()}`,
    email: `${role}@example.com`,
    user: {
      _id: id,
      firebaseUid: `uid-${id.toString()}`,
      email: `${role}@example.com`,
      displayName: role,
      role,
      preferredLanguage: "kn",
      savedArtisanIds: [],
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  };
}

describe("Zod schemas, contact privacy & coordinator scope", () => {
  it("defaults Heritage Vault creations to private + sensitive", () => {
    const parsed = heritageCreateSchema.parse({
      title: "Sample Gold Motif",
      craftCategory: "goldsmith",
      description: "Notebook sketch preserved from 1990.",
      attribution: "Workshop Archive",
    });
    expect(parsed.visibility).toBe("private");
    expect(parsed.containsSensitiveInfo).toBe(true);
  });

  it("validates artisan profile and order payloads strictly", () => {
    const badArtisan = artisanUpsertSchema.safeParse({ name: "A" });
    expect(badArtisan.success).toBe(false);

    const okOrder = orderCreateSchema.safeParse({
      artisanId: new ObjectId().toString(),
      enquiryId: new ObjectId().toString(),
      customerName: "Ramesh",
      workDescription: "Custom 22k gold Karimani chain",
    });
    expect(okOrder.success).toBe(true);
  });

  it("redacts private phone/whatsapp when artisan chooses platform contact", () => {
    const ownerId = new ObjectId();
    const otherId = new ObjectId();
    const artisanDoc = {
      userId: ownerId,
      contactPreferences: {
        phone: "9999999999",
        whatsapp: "8888888888",
        preferredMethod: "platform" as const,
      },
    };

    const publicView = sanitizeArtisanForViewer(artisanDoc, null);
    expect(publicView.contactPreferences).toEqual({ preferredMethod: "platform" });

    const customerView = sanitizeArtisanForViewer(artisanDoc, mockAuthUser(otherId, "customer"));
    expect(customerView.contactPreferences.phone).toBeUndefined();

    const ownerView = sanitizeArtisanForViewer(artisanDoc, mockAuthUser(ownerId, "artisan"));
    expect(ownerView.contactPreferences.phone).toBe("9999999999");
  });

  it("restricts coordinator heritage access to owned or assigned artisans only", () => {
    const coordId = new ObjectId();
    const assignedArtisanId = new ObjectId();
    const unrelatedArtisanId = new ObjectId();
    const creatorId = new ObjectId();

    const coordViewer = mockAuthUser(coordId, "coordinator");
    const managedSet = new Set([assignedArtisanId.toString()]);

    expect(
      canAccessManagedHeritage(
        { createdBy: creatorId, artisanId: assignedArtisanId },
        coordViewer,
        managedSet
      )
    ).toBe(true);

    expect(
      canAccessManagedHeritage(
        { createdBy: creatorId, artisanId: unrelatedArtisanId },
        coordViewer,
        managedSet
      )
    ).toBe(false);
  });
});
