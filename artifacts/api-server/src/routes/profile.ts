import { getAuth } from "@clerk/express";
import {
  GetMyProfileResponse,
  SaveMyProfileBody,
  SaveMyProfileResponse,
} from "@workspace/api-zod";
import { db, userProfiles, users } from "@workspace/db";
import { eq } from "drizzle-orm";
import { Router, type IRouter } from "express";
import { isAdminUser } from "../lib/admin";

const router: IRouter = Router();

router.get("/profile", async (req, res): Promise<void> => {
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

  res.json(
    GetMyProfileResponse.parse({
      displayName: profile?.displayName ?? null,
      isAdmin: await isAdminUser(userId),
    }),
  );
});

router.put("/profile", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Sign in required." });
    return;
  }

  const submittedName =
    typeof req.body?.displayName === "string"
      ? req.body.displayName.trim()
      : req.body?.displayName;
  const parsedInput = SaveMyProfileBody.safeParse({
    displayName: submittedName,
  });

  if (!parsedInput.success) {
    req.log.warn("Rejected invalid display name");
    res.status(400).json({ error: "Enter a name between 1 and 100 characters." });
    return;
  }

  const profile = await db.transaction(async (tx) => {
    const [savedProfile] = await tx
      .insert(userProfiles)
      .values({
        clerkUserId: userId,
        displayName: parsedInput.data.displayName,
      })
      .onConflictDoUpdate({
        target: userProfiles.clerkUserId,
        set: { displayName: parsedInput.data.displayName, updatedAt: new Date() },
      })
      .returning({ displayName: userProfiles.displayName });

    await tx
      .insert(users)
      .values({
        clerkUserId: userId,
        displayName: parsedInput.data.displayName,
      })
      .onConflictDoUpdate({
        target: users.clerkUserId,
        set: { displayName: parsedInput.data.displayName, updatedAt: new Date() },
      });

    return savedProfile;
  });

  res.json(SaveMyProfileResponse.parse({ ...profile, isAdmin: await isAdminUser(userId) }));
});

export default router;
