import { Router, type IRouter } from "express";
import { db, usersTable, investmentPlansTable, investmentsTable, transactionsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import {
  GetInvestmentPlansResponse,
  GetPortfolioResponse,
  GetMyInvestmentsResponse,
  CreateInvestmentBody,
} from "@workspace/api-zod";
import { requireAuth } from "./users";

const router: IRouter = Router();

router.get("/investments/plans", async (req, res) => {
  try {
    const plans = await db.select().from(investmentPlansTable).where(eq(investmentPlansTable.isActive, true));
    const data = GetInvestmentPlansResponse.parse(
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
    req.log.error({ err }, "Error fetching plans");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/investments/portfolio", requireAuth, async (req: any, res) => {
  try {
    const users = await db.select().from(usersTable).where(eq(usersTable.clerkId, req.clerkUserId)).limit(1);
    if (!users.length) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    let user = users[0];

    // ── Auto-complete investments whose endDate has passed ──────────────────
    const now = new Date();
    const dueInvestments = await db
      .select()
      .from(investmentsTable)
      .where(and(eq(investmentsTable.userId, user.id), eq(investmentsTable.status, "active")));

    const completed = dueInvestments.filter(inv => new Date(inv.endDate) <= now);
    if (completed.length > 0) {
      let balanceDelta = 0;
      let earningsDelta = 0;
      let investedDelta = 0;
      for (const inv of completed) {
        const profit = parseFloat(inv.expectedReturn) - parseFloat(inv.amount);
        balanceDelta += parseFloat(inv.expectedReturn);
        earningsDelta += profit;
        investedDelta += parseFloat(inv.amount);
        await db
          .update(investmentsTable)
          .set({ status: "completed" })
          .where(eq(investmentsTable.id, inv.id));
      }
      const [updated] = await db
        .update(usersTable)
        .set({
          balance: (parseFloat(user.balance) + balanceDelta).toString(),
          totalEarnings: (parseFloat(user.totalEarnings) + earningsDelta).toString(),
          totalInvested: Math.max(0, parseFloat(user.totalInvested) - investedDelta).toString(),
        })
        .where(eq(usersTable.id, user.id))
        .returning();
      user = updated;
    }
    // ───────────────────────────────────────────────────────────────────────

    const activeInvestments = await db
      .select()
      .from(investmentsTable)
      .where(and(eq(investmentsTable.userId, user.id), eq(investmentsTable.status, "active")));

    const pendingTxs = await db
      .select()
      .from(transactionsTable)
      .where(and(eq(transactionsTable.userId, user.id), eq(transactionsTable.status, "pending")));

    const recentTxs = await db
      .select()
      .from(transactionsTable)
      .where(eq(transactionsTable.userId, user.id))
      .orderBy(desc(transactionsTable.createdAt))
      .limit(5);

    const recentInvs = await db
      .select()
      .from(investmentsTable)
      .where(eq(investmentsTable.userId, user.id))
      .orderBy(desc(investmentsTable.createdAt))
      .limit(5);

    const allActivity = [
      ...recentTxs.map((t, i) => ({
        id: t.id * 1000 + i,
        type: t.type,
        description: `${t.type === "deposit" ? "Deposit" : "Withdrawal"} - ${t.status}`,
        amount: parseFloat(t.amount),
        date: t.createdAt.toISOString(),
      })),
      ...recentInvs.map((inv, i) => ({
        id: inv.id * 1000 + i + 500,
        type: "investment",
        description: `Investment started`,
        amount: parseFloat(inv.amount),
        date: inv.createdAt.toISOString(),
      })),
    ]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);

    const data = GetPortfolioResponse.parse({
      totalBalance: parseFloat(user.balance),
      totalInvested: parseFloat(user.totalInvested),
      totalEarnings: parseFloat(user.totalEarnings),
      activeInvestments: activeInvestments.length,
      pendingTransactions: pendingTxs.length,
      recentActivity: allActivity,
    });
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Error fetching portfolio");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/investments", requireAuth, async (req: any, res) => {
  try {
    const users = await db.select().from(usersTable).where(eq(usersTable.clerkId, req.clerkUserId)).limit(1);
    if (!users.length) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const investments = await db
      .select({
        inv: investmentsTable,
        planName: investmentPlansTable.name,
      })
      .from(investmentsTable)
      .leftJoin(investmentPlansTable, eq(investmentsTable.planId, investmentPlansTable.id))
      .where(eq(investmentsTable.userId, users[0].id))
      .orderBy(desc(investmentsTable.createdAt));

    const data = GetMyInvestmentsResponse.parse(
      investments.map(({ inv, planName }) => ({
        id: inv.id,
        planId: inv.planId,
        planName: planName || "Unknown Plan",
        amount: parseFloat(inv.amount),
        expectedReturn: parseFloat(inv.expectedReturn),
        status: inv.status,
        startDate: inv.startDate.toISOString(),
        endDate: inv.endDate.toISOString(),
        createdAt: inv.createdAt.toISOString(),
      }))
    );
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Error fetching investments");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/investments", requireAuth, async (req: any, res) => {
  try {
    const parsed = CreateInvestmentBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const { planId, amount } = parsed.data;

    const users = await db.select().from(usersTable).where(eq(usersTable.clerkId, req.clerkUserId)).limit(1);
    if (!users.length) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    const user = users[0];

    const plans = await db.select().from(investmentPlansTable).where(eq(investmentPlansTable.id, planId)).limit(1);
    if (!plans.length || !plans[0].isActive) {
      res.status(404).json({ error: "Plan not found" });
      return;
    }
    const plan = plans[0];

    if (parseFloat(user.balance) < amount) {
      res.status(400).json({ error: "Insufficient balance" });
      return;
    }

    const expectedReturn = amount * (1 + parseFloat(plan.returnRate) / 100);
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + plan.durationDays);

    const [investment] = await db.insert(investmentsTable).values({
      userId: user.id,
      planId,
      amount: amount.toString(),
      expectedReturn: expectedReturn.toString(),
      status: "active",
      startDate: new Date(),
      endDate,
    }).returning();

    await db
      .update(usersTable)
      .set({
        balance: (parseFloat(user.balance) - amount).toString(),
        totalInvested: (parseFloat(user.totalInvested) + amount).toString(),
      })
      .where(eq(usersTable.id, user.id));

    res.status(201).json({
      id: investment.id,
      planId: investment.planId,
      planName: plan.name,
      amount: parseFloat(investment.amount),
      expectedReturn: parseFloat(investment.expectedReturn),
      status: investment.status,
      startDate: investment.startDate.toISOString(),
      endDate: investment.endDate.toISOString(),
      createdAt: investment.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Error creating investment");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
