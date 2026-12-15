import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { ObjectId } from "mongodb";

const state = vi.hoisted(() => ({
  authUser: null as null | {
    firebaseUid: string;
    email: string;
    user: {
      _id: ObjectId;
      role: "customer" | "artisan" | "coordinator" | "admin";
      displayName: string;
      email: string;
      isActive: boolean;
      savedArtisanIds: ObjectId[];
    };
  },
  artisans: [] as Record<string, unknown>[],
  products: [] as Record<string, unknown>[],
  enquiries: [] as Record<string, unknown>[],
  orders: [] as Record<string, unknown>[],
  heritageDesigns: [] as Record<string, unknown>[],
  notifications: [] as Record<string, unknown>[],
  users: [] as Record<string, unknown>[],
}));

function makeCursor(rows: Record<string, unknown>[]) {
  let list = [...rows];
  const cursor = {
    project: () => cursor,
    sort: () => cursor,
    skip: (n: number) => {
      list = list.slice(n);
      return cursor;
    },
    limit: (n: number) => {
      list = list.slice(0, n);
      return cursor;
    },
    toArray: async () => list,
  };
  return cursor;
}

function matchesFilter(doc: Record<string, unknown>, filter: Record<string, unknown>): boolean {
  for (const [k, v] of Object.entries(filter)) {
    if (k === "$or" && Array.isArray(v)) {
      if (!v.some((sub) => matchesFilter(doc, sub as Record<string, unknown>))) return false;
      continue;
    }
    const dv = doc[k];
    if (v && typeof v === "object" && "$in" in (v as Record<string, unknown>)) {
      const arr = (v as { $in: unknown[] }).$in.map(String);
      if (!arr.includes(String(dv))) return false;
    } else if (v && typeof v === "object" && "$ne" in (v as Record<string, unknown>)) {
      if (String(dv) === String((v as { $ne: unknown }).$ne)) return false;
    } else if (Array.isArray(dv)) {
      if (!dv.map(String).includes(String(v))) return false;
    } else if (String(dv) !== String(v)) {
      return false;
    }
  }
  return true;
}

function makeCollection(getRows: () => Record<string, unknown>[], setRows: (r: Record<string, unknown>[]) => void) {
  return {
    find: (filter: Record<string, unknown> = {}) =>
      makeCursor(getRows().filter((r) => matchesFilter(r, filter))),
    findOne: async (filter: Record<string, unknown> = {}) =>
      getRows().find((r) => matchesFilter(r, filter)) ?? null,
    countDocuments: async (filter: Record<string, unknown> = {}) =>
      getRows().filter((r) => matchesFilter(r, filter)).length,
    insertOne: async (doc: Record<string, unknown>) => {
      const _id = (doc._id as ObjectId) || new ObjectId();
      const inserted = { ...doc, _id };
      setRows([...getRows(), inserted]);
      return { insertedId: _id };
    },
    updateOne: async (filter: Record<string, unknown>, op: Record<string, unknown>) => {
      let matched = 0;
      const next = getRows().map((r) => {
        if (!matchesFilter(r, filter)) return r;
        matched += 1;
        const copy = { ...r };
        if (op.$set && typeof op.$set === "object") {
          Object.assign(copy, op.$set);
        }
        if (op.$push && typeof op.$push === "object") {
          for (const [k, val] of Object.entries(op.$push as Record<string, unknown>)) {
            const arr = Array.isArray(copy[k]) ? [...(copy[k] as unknown[])] : [];
            arr.push(val);
            copy[k] = arr;
          }
        }
        return copy;
      });
      setRows(next);
      return { matchedCount: matched };
    },
    updateMany: async (filter: Record<string, unknown>, op: Record<string, unknown>) => {
      let matched = 0;
      const next = getRows().map((r) => {
        if (!matchesFilter(r, filter)) return r;
        matched += 1;
        return { ...r, ...(op.$set as Record<string, unknown>) };
      });
      setRows(next);
      return { matchedCount: matched };
    },
  };
}

vi.mock("@/lib/db/mongodb", () => ({
  isDatabaseConfigured: () => true,
  getDb: async () => ({ command: async () => ({ ok: 1 }) }),
}));

vi.mock("@/lib/db/collections", () => ({
  ensureIndexes: async () => {},
  getCollections: async () => ({
    users: makeCollection(() => state.users, (r) => (state.users = r)),
    artisans: makeCollection(() => state.artisans, (r) => (state.artisans = r)),
    products: makeCollection(() => state.products, (r) => (state.products = r)),
    enquiries: makeCollection(() => state.enquiries, (r) => (state.enquiries = r)),
    orders: makeCollection(() => state.orders, (r) => (state.orders = r)),
    heritageDesigns: makeCollection(() => state.heritageDesigns, (r) => (state.heritageDesigns = r)),
    notifications: makeCollection(() => state.notifications, (r) => (state.notifications = r)),
  }),
}));

vi.mock("@/lib/rate-limit", () => ({
  checkDurableRateLimit: async () => ({ allowed: true, remaining: 9, resetAt: Date.now() + 60000, storage: "memory" }),
}));

vi.mock("@/lib/auth/server", () => {
  class MockAuthError extends Error {
    status: number;
    code: string;
    constructor(code: string, message: string, status = 401) {
      super(message);
      this.code = code;
      this.status = status;
    }
  }
  return {
    AuthError: MockAuthError,
    getOptionalAuth: async () => state.authUser,
    verifyRequestAuth: async (_req: NextRequest, allowedRoles?: string[]) => {
      if (!state.authUser) throw new MockAuthError("UNAUTHENTICATED", "Auth required", 401);
      if (allowedRoles && !allowedRoles.includes(state.authUser.user.role)) {
        throw new MockAuthError("FORBIDDEN", "Forbidden", 403);
      }
      return state.authUser;
    },
  };
});

import { POST as postArtisan } from "@/app/api/artisans/route";
import { GET as getProducts } from "@/app/api/products/route";
import { GET as getOrders, POST as postOrder } from "@/app/api/orders/route";
import { PATCH as patchHeritage } from "@/app/api/heritage/[id]/route";
import { GET as getNotifications } from "@/app/api/notifications/route";
import { POST as postUpload } from "@/app/api/upload/route";

function setActor(id: ObjectId, role: "customer" | "artisan" | "coordinator" | "admin") {
  state.authUser = {
    firebaseUid: `fb-${id.toString()}`,
    email: `${role}@test.local`,
    user: {
      _id: id,
      role,
      displayName: role,
      email: `${role}@test.local`,
      isActive: true,
      savedArtisanIds: [],
    },
  };
}

describe("API Route Integration & RBAC", () => {
  beforeEach(() => {
    state.authUser = null;
    state.artisans = [];
    state.products = [];
    state.enquiries = [];
    state.orders = [];
    state.heritageDesigns = [];
    state.notifications = [];
    state.users = [];
  });

  it("blocks customer from silently self-upgrading to artisan without confirmBecomeArtisan", async () => {
    const custId = new ObjectId();
    setActor(custId, "customer");
    state.users.push({ _id: custId, role: "customer" });

    const req = new NextRequest("http://localhost/api/artisans", {
      method: "POST",
      body: JSON.stringify({
        name: "Test User",
        location: "Udupi",
        district: "Udupi",
        state: "Karnataka",
        yearsExperience: 5,
        craftCategories: ["goldsmith"],
        skills: ["Gold rings"],
        servicesOffered: ["custom"],
        bio: "Experienced goldsmith from Coastal Karnataka.",
      }),
    });

    const res = await postArtisan(req);
    expect(res.status).toBe(403);
  });

  it("hides products of pending/unapproved artisans from public GET /api/products", async () => {
    const pendingArtisanId = new ObjectId();
    const approvedArtisanId = new ObjectId();
    state.artisans.push(
      { _id: pendingArtisanId, userId: new ObjectId(), approvalStatus: "pending", visibility: "public" },
      { _id: approvedArtisanId, userId: new ObjectId(), approvalStatus: "approved", visibility: "public" }
    );
    state.products.push(
      { _id: new ObjectId(), artisanId: pendingArtisanId, name: "Pending Ring", isActive: true },
      { _id: new ObjectId(), artisanId: approvedArtisanId, name: "Approved Necklace", isActive: true }
    );

    const res = await getProducts(new NextRequest("http://localhost/api/products"));
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.data.products).toHaveLength(1);
    expect(json.data.products[0].name).toBe("Approved Necklace");
  });

  it("links enquiry -> order -> customerId, blocks duplicates, and isolates customer orders", async () => {
    const artUserId = new ObjectId();
    const artDocId = new ObjectId();
    const custA = new ObjectId();
    const custB = new ObjectId();
    const enqId = new ObjectId();

    state.artisans.push({
      _id: artDocId,
      userId: artUserId,
      approvalStatus: "approved",
      visibility: "public",
    });
    state.enquiries.push({
      _id: enqId,
      referenceCode: "KS-ENQ-12345",
      customerId: custA,
      customerName: "Customer A",
      artisanId: artDocId,
      requiredService: "Mallige Sara",
      description: "Custom 22k gold necklace",
      status: "new",
    });

    setActor(artUserId, "artisan");
    const createReq = new NextRequest("http://localhost/api/orders", {
      method: "POST",
      body: JSON.stringify({
        artisanId: artDocId.toString(),
        enquiryId: enqId.toString(),
        customerName: "Customer A",
        workDescription: "Custom 22k gold Mallige Sara",
      }),
    });
    const orderRes = await postOrder(createReq);
    expect(orderRes.status).toBe(201);
    const orderJson = await orderRes.json();
    expect(orderJson.data.order.customerId).toBe(custA.toString());
    expect(state.notifications).toHaveLength(1);

    // Duplicate conversion must return 409
    const dupRes = await postOrder(
      new NextRequest("http://localhost/api/orders", {
        method: "POST",
        body: JSON.stringify({
          artisanId: artDocId.toString(),
          enquiryId: enqId.toString(),
          customerName: "Customer A",
          workDescription: "Duplicate order",
        }),
      })
    );
    expect(dupRes.status).toBe(409);

    // Customer A sees their order; Customer B sees empty list
    setActor(custA, "customer");
    const custARes = await (await getOrders(new NextRequest("http://localhost/api/orders"))).json();
    expect(custARes.data.orders).toHaveLength(1);

    setActor(custB, "customer");
    const custBRes = await (await getOrders(new NextRequest("http://localhost/api/orders"))).json();
    expect(custBRes.data.orders).toHaveLength(0);
  });

  it("blocks unrelated coordinator from modifying heritage record & blocks publishing sensitive records", async () => {
    const ownerId = new ObjectId();
    const coordId = new ObjectId();
    const adminId = new ObjectId();
    const heritageId = new ObjectId();
    const unrelatedArtisanId = new ObjectId();

    state.heritageDesigns.push({
      _id: heritageId,
      designCode: "KS-HER-9999",
      createdBy: ownerId,
      artisanId: unrelatedArtisanId,
      containsSensitiveInfo: true,
      visibility: "private",
      approvalStatus: "draft",
      isArchived: false,
    });

    setActor(coordId, "coordinator");
    const coordRes = await patchHeritage(
      new NextRequest(`http://localhost/api/heritage/${heritageId.toString()}`, {
        method: "PATCH",
        body: JSON.stringify({ title: "Hijack" }),
      }),
      { params: Promise.resolve({ id: heritageId.toString() }) }
    );
    expect(coordRes.status).toBe(403);

    // Even admin cannot approve while containsSensitiveInfo is true
    setActor(adminId, "admin");
    const sensRes = await patchHeritage(
      new NextRequest(`http://localhost/api/heritage/${heritageId.toString()}`, {
        method: "PATCH",
        body: JSON.stringify({ visibility: "public", approvalStatus: "approved" }),
      }),
      { params: Promise.resolve({ id: heritageId.toString() }) }
    );
    expect(sensRes.status).toBe(400);
  });

  it("blocks unauthenticated requests on notifications and uploads cleanly", async () => {
    const nRes = await getNotifications(new NextRequest("http://localhost/api/notifications"));
    expect(nRes.status).toBe(401);

    const uRes = await postUpload(new NextRequest("http://localhost/api/upload", { method: "POST" }));
    expect(uRes.status).toBe(401);
  });
});
