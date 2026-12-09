import { apiOk } from "@/lib/utils";
import { isDatabaseConfigured, getDb } from "@/lib/db/mongodb";
import { isFirebaseAdminConfigured } from "@/lib/auth/firebase-admin";

export async function GET() {
  const dbConfigured = isDatabaseConfigured();
  const firebaseConfigured = isFirebaseAdminConfigured();
  const cloudinaryConfigured = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

  let dbConnected = false;
  if (dbConfigured) {
    try {
      const db = await getDb();
      await db.command({ ping: 1 });
      dbConnected = true;
    } catch {
      dbConnected = false;
    }
  }

  return apiOk({
    status: "ok",
    services: {
      database: { configured: dbConfigured, connected: dbConnected },
      firebaseAdmin: { configured: firebaseConfigured },
      cloudinary: { configured: cloudinaryConfigured },
    },
  });
}
