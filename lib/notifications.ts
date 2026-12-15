import type { ObjectId } from "mongodb";
import { getCollections } from "@/lib/db/collections";

export async function createNotification(input: {
  userId?: ObjectId;
  type: string;
  titleKn: string;
  titleEn: string;
  messageKn: string;
  messageEn: string;
  link?: string;
}): Promise<void> {
  if (!input.userId) return;
  try {
    const cols = await getCollections();
    await cols.notifications.insertOne({
      userId: input.userId,
      type: input.type,
      titleKn: input.titleKn,
      titleEn: input.titleEn,
      messageKn: input.messageKn,
      messageEn: input.messageEn,
      link: input.link,
      isRead: false,
      createdAt: new Date(),
    });
  } catch (err) {
    console.warn(
      "[Notifications] Failed to record notification:",
      err instanceof Error ? err.message : "Unknown error"
    );
  }
}
