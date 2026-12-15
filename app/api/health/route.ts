import { apiOk } from "@/lib/utils";
import { isDatabaseConfigured, getDb } from "@/lib/db/mongodb";
import { checkFirebaseAdminHealth } from "@/lib/auth/firebase-admin";

export async function GET() {
  const dbConfigured = isDatabaseConfigured();
  const firebaseHealth = checkFirebaseAdminHealth();
  const cloudinaryConfigured = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim()
  );

  let dbConnected = false;
  if (dbConfigured) {
    try {
      const db = await getDb();
      await db.command({ ping: 1 });
      dbConnected = true;
    } catch (err) {
      console.error(
        "[Health] MongoDB ping failed:",
        err instanceof Error ? err.message : "Unknown error"
      );
      dbConnected = false;
    }
  }

  const allHealthy =
    (!dbConfigured || dbConnected) &&
    (!firebaseHealth.configured || firebaseHealth.initialized);

  return apiOk(
    {
      status: allHealthy ? "ok" : "degraded",
      services: {
        database: { configured: dbConfigured, connected: dbConnected },
        firebaseAdmin: firebaseHealth,
        cloudinary: { configured: cloudinaryConfigured },
      },
    },
    200
  );
}
