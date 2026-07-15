import { Router } from "express";
import { db } from "@workspace/db";
import { installmentsTable, usersTable, systemConfigTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../middlewares/auth";

const router = Router();

function fmtInstallment(inst: any) {
  return {
    id: inst.id,
    userId: inst.userId,
    number: inst.number,
    amount: Number(inst.amount),
    dueDate: typeof inst.dueDate === "string" ? inst.dueDate : inst.dueDate?.toISOString?.()?.split("T")[0],
    status: inst.status,
    paidAt: inst.paidAt ? inst.paidAt.toISOString() : null,
  };
}

// GET /installments — current user
router.get("/installments", requireAuth, async (req, res) => {
  const user = (req as any).user;
  try {
    const rows = await db
      .select()
      .from(installmentsTable)
      .where(eq(installmentsTable.userId, user.id))
      .orderBy(installmentsTable.number);
    res.json(rows.map(fmtInstallment));
  } catch (err) {
    req.log.error({ err }, "Get installments error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /installments/summary — current user
router.get("/installments/summary", requireAuth, async (req, res) => {
  const user = (req as any).user;
  try {
    const [cfg] = await db.select().from(systemConfigTable).limit(1);
    const monthlyAmount = Number(cfg?.monthlyAmount ?? 7.5);
    const totalInstallments = cfg?.totalInstallments ?? 10;
    const totalAmount = monthlyAmount * totalInstallments;

    const agg = await db
      .select({
        paidCount: sql<number>`count(*) filter (where status = 'paid')`,
        pendingCount: sql<number>`count(*) filter (where status != 'paid')`,
        totalPaid: sql<number>`coalesce(sum(amount::numeric) filter (where status = 'paid'), 0)`,
      })
      .from(installmentsTable)
      .where(eq(installmentsTable.userId, user.id));

    const paidCount = Number(agg[0]?.paidCount ?? 0);
    const pendingCount = Number(agg[0]?.pendingCount ?? 0);
    const totalPaid = Number(agg[0]?.totalPaid ?? 0);
    const progressPercent = totalInstallments > 0 ? Math.round((paidCount / totalInstallments) * 100) : 0;

    res.json({ totalInstallments, paidCount, pendingCount, monthlyAmount, totalAmount, totalPaid, progressPercent });
  } catch (err) {
    req.log.error({ err }, "Get summary error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /admin/installments — all users (admin)
router.get("/admin/installments", requireAuth, requireAdmin, async (req, res) => {
  try {
    const rows = await db
      .select({
        id: installmentsTable.id,
        userId: installmentsTable.userId,
        userName: usersTable.name,
        userEmail: usersTable.email,
        number: installmentsTable.number,
        amount: installmentsTable.amount,
        dueDate: installmentsTable.dueDate,
        status: installmentsTable.status,
        paidAt: installmentsTable.paidAt,
      })
      .from(installmentsTable)
      .innerJoin(usersTable, eq(installmentsTable.userId, usersTable.id))
      .orderBy(usersTable.name, installmentsTable.number);

    res.json(
      rows.map((r) => ({
        id: r.id,
        userId: r.userId,
        userName: r.userName,
        userEmail: r.userEmail,
        number: r.number,
        amount: Number(r.amount),
        dueDate: typeof r.dueDate === "string" ? r.dueDate : (r.dueDate as any)?.toISOString?.()?.split("T")[0],
        status: r.status,
        paidAt: r.paidAt ? r.paidAt.toISOString() : null,
      }))
    );
  } catch (err) {
    req.log.error({ err }, "List all installments error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /admin/installments/:id — update status (admin)
router.patch("/admin/installments/:id", requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { status, paidAt } = req.body;
  if (!status) { res.status(400).json({ error: "status required" }); return; }
  try {
    const updates: any = { status };
    if (status === "paid") {
      updates.paidAt = paidAt ? new Date(paidAt) : new Date();
    } else {
      updates.paidAt = null;
    }
    const [inst] = await db.update(installmentsTable).set(updates).where(eq(installmentsTable.id, id)).returning();
    if (!inst) { res.status(404).json({ error: "Installment not found" }); return; }

    // Update user points: +10 per confirmed payment, -10 per reversal
    if (status === "paid") {
      await db.update(usersTable).set({ points: sql`points + 10` }).where(eq(usersTable.id, inst.userId));
    } else if (updates.paidAt === null) {
      await db.update(usersTable).set({ points: sql`greatest(points - 10, 0)` }).where(eq(usersTable.id, inst.userId));
    }

    res.json(fmtInstallment(inst));
  } catch (err) {
    req.log.error({ err }, "Update installment error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
