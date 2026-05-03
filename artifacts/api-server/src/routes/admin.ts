import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { db, usersTable, investmentPlansTable, transactionsTable, investmentsTable } from "@workspace/db";
import { eq, count, sum, and } from "drizzle-orm";
import {
  GetAdminStatsResponse,
  GetAdminUsersResponse,
  UpdateAdminUserParams,
  UpdateAdminUserBody,
  GetAdminTransactionsResponse,
  UpdateAdminTransactionParams,
  UpdateAdminTransactionBody,
  GetAdminPlansResponse,
  CreateAdminPlanBody,
  UpdateAdminPlanParams,
  UpdateAdminPlanBody,
  DeleteAdminPlanParams,
  DeleteAdminPlanResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const requireAdmin = async (req: any, res: any, next: any) => {
  const auth = getAuth(req);
  if (!auth?.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const users = await db.select().from(usersTable).where(eq(usersTable.clerkId, auth.userId)).limit(1);
  if (!users.length || users[0].role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  req.clerkUserId = auth.userId;
  req.adminUser = users[0];
  next();
};

router.get("/admin/stats", requireAdmin, async (req: any, res) => {
  try {
    const [totalUsersRow] = await db.select({ count: count() }).from(usersTable);
    const [activeUsersRow] = await db.select({ count: count() }).from(usersTable).where(eq(usersTable.status, "active"));
    const [totalInvestedRow] = await db.select({ total: sum(investmentsTable.amount) }).from(investmentsTable);
    const [totalTxRow] = await db.select({ count: count() }).from(transactionsTable);
    const [pendingDepRow] = await db.select({ count: count() }).from(transactionsTable).where(and(eq(transactionsTable.status, "pending"), eq(transactionsTable.type, "deposit")));
    const [pendingWithdRow] = await db.select({ count: count() }).from(transactionsTable).where(and(eq(transactionsTable.status, "pending"), eq(transactionsTable.type, "withdrawal")));
    const [earningsRow] = await db.select({ total: sum(usersTable.totalEarnings) }).from(usersTable);

    const data = GetAdminStatsResponse.parse({
      totalUsers: Number(totalUsersRow.count),
      activeUsers: Number(activeUsersRow.count),
      totalInvested: parseFloat(totalInvestedRow.total || "0"),
      totalTransactions: Number(totalTxRow.count),
      pendingDeposits: Number(pendingDepRow.count),
      pendingWithdrawals: Number(pendingWithdRow.count),
      totalPlatformEarnings: parseFloat(earningsRow.total || "0"),
    });
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Error fetching admin stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/admin/users", requireAdmin, async (req: any, res) => {
  try {
    const users = await db.select().from(usersTable);

    const userIds = users.map((u) => u.id);
    const invCounts: Record<number, number> = {};
    const txCounts: Record<number, number> = {};

    for (const uid of userIds) {
      const [invRow] = await db.select({ count: count() }).from(investmentsTable).where(eq(investmentsTable.userId, uid));
      const [txRow] = await db.select({ count: count() }).from(transactionsTable).where(eq(transactionsTable.userId, uid));
      invCounts[uid] = Number(invRow.count);
      txCounts[uid] = Number(txRow.count);
    }

    const data = GetAdminUsersResponse.parse(
      users.map((u) => ({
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
        investmentCount: invCounts[u.id] || 0,
        transactionCount: txCounts[u.id] || 0,
      }))
    );
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Error fetching admin users");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/admin/users/:userId", requireAdmin, async (req: any, res) => {
  try {
    const params = UpdateAdminUserParams.safeParse({ userId: req.params.userId });
    if (!params.success) {
      res.status(400).json({ error: "Invalid user ID" });
      return;
    }
    const body = UpdateAdminUserBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: body.error.message });
      return;
    }

    const updateData: Record<string, any> = {};
    if (body.data.role !== undefined) updateData.role = body.data.role;
    if (body.data.status !== undefined) updateData.status = body.data.status;
    if (body.data.balance !== undefined) updateData.balance = body.data.balance.toString();

    const updated = await db
      .update(usersTable)
      .set(updateData)
      .where(eq(usersTable.id, params.data.userId))
      .returning();

    if (!updated.length) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const u = updated[0];
    const [invRow] = await db.select({ count: count() }).from(investmentsTable).where(eq(investmentsTable.userId, u.id));
    const [txRow] = await db.select({ count: count() }).from(transactionsTable).where(eq(transactionsTable.userId, u.id));

    res.json({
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
      investmentCount: Number(invRow.count),
      transactionCount: Number(txRow.count),
    });
  } catch (err) {
    req.log.error({ err }, "Error updating user");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/admin/transactions", requireAdmin, async (req: any, res) => {
  try {
    const txs = await db
      .select({
        tx: transactionsTable,
        username: usersTable.username,
      })
      .from(transactionsTable)
      .leftJoin(usersTable, eq(transactionsTable.userId, usersTable.id))
      .orderBy(transactionsTable.createdAt);

    const data = GetAdminTransactionsResponse.parse(
      txs.map(({ tx, username }) => ({
        id: tx.id,
        userId: tx.userId,
        username: username || "Unknown",
        type: tx.type,
        amount: parseFloat(tx.amount),
        status: tx.status,
        walletAddress: tx.walletAddress || null,
        notes: tx.notes || null,
        createdAt: tx.createdAt.toISOString(),
        updatedAt: tx.updatedAt.toISOString(),
      }))
    );
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Error fetching admin transactions");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/admin/transactions/:transactionId", requireAdmin, async (req: any, res) => {
  try {
    const params = UpdateAdminTransactionParams.safeParse({ transactionId: req.params.transactionId });
    if (!params.success) {
      res.status(400).json({ error: "Invalid transaction ID" });
      return;
    }
    const body = UpdateAdminTransactionBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: body.error.message });
      return;
    }

    const txRows = await db.select().from(transactionsTable).where(eq(transactionsTable.id, params.data.transactionId)).limit(1);
    if (!txRows.length) {
      res.status(404).json({ error: "Transaction not found" });
      return;
    }
    const tx = txRows[0];

    const [updated] = await db
      .update(transactionsTable)
      .set({ status: body.data.status, notes: body.data.notes ?? tx.notes })
      .where(eq(transactionsTable.id, params.data.transactionId))
      .returning();

    if (body.data.status === "approved") {
      const userRows = await db.select().from(usersTable).where(eq(usersTable.id, tx.userId)).limit(1);
      if (userRows.length) {
        const user = userRows[0];
        if (tx.type === "deposit") {
          await db.update(usersTable).set({ balance: (parseFloat(user.balance) + parseFloat(tx.amount)).toString() }).where(eq(usersTable.id, user.id));
        } else if (tx.type === "withdrawal") {
          const newBalance = Math.max(0, parseFloat(user.balance) - parseFloat(tx.amount));
          await db.update(usersTable).set({ balance: newBalance.toString() }).where(eq(usersTable.id, user.id));
        }
      }
    }

    const userRows2 = await db.select().from(usersTable).where(eq(usersTable.id, updated.userId)).limit(1);
    const username = userRows2[0]?.username || "Unknown";

    res.json({
      id: updated.id,
      userId: updated.userId,
      username,
      type: updated.type,
      amount: parseFloat(updated.amount),
      status: updated.status,
      walletAddress: updated.walletAddress || null,
      notes: updated.notes || null,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Error updating transaction");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/admin/plans", requireAdmin, async (req: any, res) => {
  try {
    const plans = await db.select().from(investmentPlansTable);
    const data = GetAdminPlansResponse.parse(
      plans.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        minAmount: parseFloat(p.minAmount),
        maxAmount: parseFloat(p.maxAmount),
        returnRate: parseFloat(p.returnRate),
        durationDays: p.durationDays,
        isActive: p.isActive,
      }))
    );
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Error fetching admin plans");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/admin/plans", requireAdmin, async (req: any, res) => {
  try {
    const body = CreateAdminPlanBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: body.error.message });
      return;
    }
    const { name, description, minAmount, maxAmount, returnRate, durationDays, isActive } = body.data;

    const [plan] = await db.insert(investmentPlansTable).values({
      name,
      description,
      minAmount: minAmount.toString(),
      maxAmount: maxAmount.toString(),
      returnRate: returnRate.toString(),
      durationDays,
      isActive,
    }).returning();

    res.status(201).json({
      id: plan.id,
      name: plan.name,
      description: plan.description,
      minAmount: parseFloat(plan.minAmount),
      maxAmount: parseFloat(plan.maxAmount),
      returnRate: parseFloat(plan.returnRate),
      durationDays: plan.durationDays,
      isActive: plan.isActive,
    });
  } catch (err) {
    req.log.error({ err }, "Error creating plan");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/admin/plans/:planId", requireAdmin, async (req: any, res) => {
  try {
    const params = UpdateAdminPlanParams.safeParse({ planId: req.params.planId });
    if (!params.success) {
      res.status(400).json({ error: "Invalid plan ID" });
      return;
    }
    const body = UpdateAdminPlanBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: body.error.message });
      return;
    }
    const { name, description, minAmount, maxAmount, returnRate, durationDays, isActive } = body.data;

    const [plan] = await db
      .update(investmentPlansTable)
      .set({ name, description, minAmount: minAmount.toString(), maxAmount: maxAmount.toString(), returnRate: returnRate.toString(), durationDays, isActive })
      .where(eq(investmentPlansTable.id, params.data.planId))
      .returning();

    if (!plan) {
      res.status(404).json({ error: "Plan not found" });
      return;
    }

    res.json({
      id: plan.id,
      name: plan.name,
      description: plan.description,
      minAmount: parseFloat(plan.minAmount),
      maxAmount: parseFloat(plan.maxAmount),
      returnRate: parseFloat(plan.returnRate),
      durationDays: plan.durationDays,
      isActive: plan.isActive,
    });
  } catch (err) {
    req.log.error({ err }, "Error updating plan");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/admin/plans/:planId", requireAdmin, async (req: any, res) => {
  try {
    const params = DeleteAdminPlanParams.safeParse({ planId: req.params.planId });
    if (!params.success) {
      res.status(400).json({ error: "Invalid plan ID" });
      return;
    }

    await db.delete(investmentPlansTable).where(eq(investmentPlansTable.id, params.data.planId));
    const data = DeleteAdminPlanResponse.parse({ success: true });
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Error deleting plan");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
