import { getAuth } from "@clerk/express";
import { db, userProfiles } from "@workspace/db";
import { eq } from "drizzle-orm";
import { Router, type IRouter } from "express";

const router: IRouter = Router();

router.get("/profile", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Sign in required." });
    return;
  }

  const [profile] = await db
    .select({ displayName: userProfiles.displayName })
    .from(userProfiles)
    .where(eq(userProfiles.clerkUserId, userId))
    .limit(1);

  res.json({ displayName: profile?.displayName ?? null });
});

router.put("/profile", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Sign in required." });
    return;
  }

  const displayName =
    typeof req.body?.displayName === "string" ? req.body.displayName.trim() : "";
  if (!displayName || displayName.length > 100) {
    res.status(400).json({ error: "Enter a name between 1 and 100 characters." });
    return;
  }

  const [profile] = await db
    .insert(userProfiles)
    .values({ clerkUserId: userId, displayName })
    .onConflictDoUpdate({
      target: userProfiles.clerkUserId,
      set: { displayName, updatedAt: new Date() },
    })
    .returning({ displayName: userProfiles.displayName });

  res.json({ displayName: profile.displayName });
});

export default router;
