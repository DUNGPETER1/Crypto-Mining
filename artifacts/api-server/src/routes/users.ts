import { Router, type IRouter } from "express";
import { getAuth, clerkClient } from "@clerk/express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { GetMeResponse, SyncUserResponse } from "@workspace/api-zod";

const router: IRouter = Router();

const requireAuth = (req: any, res: any, next: any) => {
  const auth = getAuth(req);
  if (!auth?.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  req.clerkUserId = auth.userId;
  next();
};

router.get("/users/me", requireAuth, async (req: any, res) => {
  try {
    const rows = await db.select().from(usersTable).where(eq(usersTable.clerkId, req.clerkUserId)).limit(1);
    if (!rows.length) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    const u = rows[0];
    const data = GetMeResponse.parse({
      id: u.id,
      clerkId: u.clerkId,
      username: u.username,
      email: u.email,
      role: u.role,
      status: u.status,
      balance: parseFloat(u.balance),
      totalInvested: parseFloat(u.totalInvested),
      totalEarnings: parseFloat(u.totalEarnings),
      createdAt: u.createdAt.toISOString(),
    });
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Error fetching user");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/users/me/sync", requireAuth, async (req: any, res) => {
  try {
    const clerkId = req.clerkUserId;

    // Fetch real user data from Clerk
    const clerkUser = await clerkClient.users.getUser(clerkId);
    const email =
      clerkUser.emailAddresses?.[0]?.emailAddress ||
      clerkId + "@crypto.local";
    const username =
      (clerkUser.firstName && clerkUser.lastName
        ? `${clerkUser.firstName} ${clerkUser.lastName}`
        : clerkUser.firstName || clerkUser.username || email.split("@")[0]);

    const existing = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId)).limit(1);

    let user;
    if (existing.length) {
      // Update name/email from Clerk but NEVER overwrite role or balance
      const [updated] = await db
        .update(usersTable)
        .set({ username, email })
        .where(eq(usersTable.clerkId, clerkId))
        .returning();
      user = updated;
    } else {
      const inserted = await db.insert(usersTable).values({
        clerkId,
        username,
        email,
        role: "member",
        status: "active",
      }).returning();
      user = inserted[0];
    }

    const data = SyncUserResponse.parse({
      id: user.id,
      clerkId: user.clerkId,
      username: user.username,
      email: user.email,
      role: user.role,
      status: user.status,
      balance: parseFloat(user.balance),
      totalInvested: parseFloat(user.totalInvested),
      totalEarnings: parseFloat(user.totalEarnings),
      createdAt: user.createdAt.toISOString(),
    });
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Error syncing user");
    res.status(500).json({ error: "Internal server error" });
  }
});

export { requireAuth };
export default router;
