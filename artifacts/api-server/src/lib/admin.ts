import { clerkClient } from "@clerk/express";
import { adminBootstrap, adminUsers, db } from "@workspace/db";
import { eq } from "drizzle-orm";

export async function isAdminUser(userId: string | null | undefined): Promise<boolean> {
  if (!userId) return false;
  const [admin] = await db.select().from(adminUsers)
    .where(eq(adminUsers.clerkUserId, userId)).limit(1);
  if (admin) return true;

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!email) return false;
  const [completed] = await db.select().from(adminBootstrap)
    .where(eq(adminBootstrap.key, "initial-admin")).limit(1);
  if (completed) return false;

  // Resolve the authenticated identity in this environment, never a client-supplied email.
  const account = await clerkClient.users.getUser(userId);
  if (!account.emailAddresses.some((address) =>
    address.emailAddress.toLowerCase() === email &&
    address.verification?.status === "verified"
  )) return false;

  return db.transaction(async (tx) => {
    const claimed = await tx.insert(adminBootstrap)
      .values({ key: "initial-admin", clerkUserId: userId })
      .onConflictDoNothing().returning();
    if (claimed.length) {
      await tx.insert(adminUsers).values({ clerkUserId: userId }).onConflictDoNothing();
    }
    const [role] = await tx.select().from(adminUsers)
      .where(eq(adminUsers.clerkUserId, userId)).limit(1);
    return Boolean(role);
  });
}
