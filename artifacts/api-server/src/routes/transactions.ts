import { Router, type IRouter } from "express";
import { db, usersTable, transactionsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  GetMyTransactionsResponse,
  CreateTransactionBody,
} from "@workspace/api-zod";
import { requireAuth } from "./users";

const router: IRouter = Router();

router.get("/transactions", requireAuth, async (req: any, res) => {
  try {
    const users = await db.select().from(usersTable).where(eq(usersTable.clerkId, req.clerkUserId)).limit(1);
    if (!users.length) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const txs = await db
      .select()
      .from(transactionsTable)
      .where(eq(transactionsTable.userId, users[0].id))
      .orderBy(desc(transactionsTable.createdAt));

    const data = GetMyTransactionsResponse.parse(
      txs.map((t) => ({
        id: t.id,
        type: t.type,
        amount: parseFloat(t.amount),
        status: t.status,
        walletAddress: t.walletAddress || null,
        notes: t.notes || null,
        createdAt: t.createdAt.toISOString(),
        updatedAt: t.updatedAt.toISOString(),
      }))
    );
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Error fetching transactions");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/transactions", requireAuth, async (req: any, res) => {
  try {
    const parsed = CreateTransactionBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const { type, amount, walletAddress, notes } = parsed.data;

    const users = await db.select().from(usersTable).where(eq(usersTable.clerkId, req.clerkUserId)).limit(1);
    if (!users.length) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    if (type === "withdrawal" && parseFloat(users[0].balance) < amount) {
      res.status(400).json({ error: "Insufficient balance" });
      return;
    }

    const [tx] = await db.insert(transactionsTable).values({
      userId: users[0].id,
      type,
      amount: amount.toString(),
      status: "pending",
      walletAddress: walletAddress || null,
      notes: notes || null,
    }).returning();

    res.status(201).json({
      id: tx.id,
      type: tx.type,
      amount: parseFloat(tx.amount),
      status: tx.status,
      walletAddress: tx.walletAddress || null,
      notes: tx.notes || null,
      createdAt: tx.createdAt.toISOString(),
      updatedAt: tx.updatedAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Error creating transaction");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
