import { Router } from "express";
import { db } from "@workspace/db";
import { installmentsTable, usersTable, systemConfigTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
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
    latePointsDeducted: inst.latePointsDeducted ?? false,
    pointsAwarded: inst.pointsAwarded ?? null,
  };
}

/** Days between dueDate and now (positive = late) */
function daysLate(dueDate: string): number {
  const due = new Date(dueDate + "T00:00:00");
  const now = new Date();
  return Math.floor((now.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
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
    res.status(500).json({ error: "Erro interno" });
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
    res.status(500).json({ error: "Erro interno" });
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
        userCpf: usersTable.cpf,
        number: installmentsTable.number,
        amount: installmentsTable.amount,
        dueDate: installmentsTable.dueDate,
        status: installmentsTable.status,
        paidAt: installmentsTable.paidAt,
        latePointsDeducted: installmentsTable.latePointsDeducted,
        pointsAwarded: installmentsTable.pointsAwarded,
      })
      .from(installmentsTable)
      .innerJoin(usersTable, eq(installmentsTable.userId, usersTable.id))
      .orderBy(usersTable.name, installmentsTable.number);

    res.json(
      rows.map((r) => ({
        id: r.id,
        userId: r.userId,
        userName: r.userName,
        userCpf: r.userCpf,
        number: r.number,
        amount: Number(r.amount),
        dueDate: typeof r.dueDate === "string" ? r.dueDate : (r.dueDate as any)?.toISOString?.()?.split("T")[0],
        status: r.status,
        paidAt: r.paidAt ? r.paidAt.toISOString() : null,
        latePointsDeducted: r.latePointsDeducted ?? false,
        pointsAwarded: r.pointsAwarded ?? null,
      }))
    );
  } catch (err) {
    req.log.error({ err }, "List all installments error");
    res.status(500).json({ error: "Erro interno" });
  }
});

// GET /admin/users/:userId/installments — specific user's installments (admin)
router.get("/admin/users/:userId/installments", requireAuth, requireAdmin, async (req, res) => {
  const userId = Number(req.params.userId);
  try {
    const rows = await db
      .select()
      .from(installmentsTable)
      .where(eq(installmentsTable.userId, userId))
      .orderBy(installmentsTable.number);
    res.json(rows.map(fmtInstallment));
  } catch (err) {
    req.log.error({ err }, "Get user installments error");
    res.status(500).json({ error: "Erro interno" });
  }
});

// PATCH /admin/installments/:id — update status (admin)
router.patch("/admin/installments/:id", requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body;
  if (!status) { res.status(400).json({ error: "status obrigatório" }); return; }

  try {
    // Fetch current installment state
    const [current] = await db.select().from(installmentsTable).where(eq(installmentsTable.id, id)).limit(1);
    if (!current) { res.status(404).json({ error: "Parcela não encontrada" }); return; }

    const prevStatus = current.status;
    const updates: Record<string, any> = { status };
    let pointsDelta = 0;

    if (status === "paid") {
      updates.paidAt = new Date();

      if (prevStatus === "overdue") {
        // Already deducted -20, now give +50
        pointsDelta = 50;
        updates.pointsAwarded = 50;
      } else {
        // Was pending: check if within 7-day grace period
        const late = daysLate(current.dueDate as string);
        if (late <= 7) {
          // On time (or within grace) → +60
          pointsDelta = 60;
          updates.pointsAwarded = 60;
        } else {
          // Late and admin skipped overdue step → still +50
          pointsDelta = 50;
          updates.pointsAwarded = 50;
        }
      }
    } else if (status === "overdue") {
      updates.paidAt = null;
      if (!current.latePointsDeducted) {
        pointsDelta = -20;
        updates.latePointsDeducted = true;
      }
    } else if (status === "pending") {
      updates.paidAt = null;
      // Reverse what was given
      if (prevStatus === "paid" && current.pointsAwarded != null) {
        pointsDelta = -current.pointsAwarded;
        updates.pointsAwarded = null;
      }
      if (prevStatus === "overdue" && current.latePointsDeducted) {
        pointsDelta = 20; // restore the -20 deduction
        updates.latePointsDeducted = false;
      }
    }

    const [inst] = await db.update(installmentsTable).set(updates).where(eq(installmentsTable.id, id)).returning();

    if (pointsDelta !== 0) {
      await db
        .update(usersTable)
        .set({ points: sql`greatest(0, points + ${pointsDelta})` })
        .where(eq(usersTable.id, inst.userId));
    }

    res.json(fmtInstallment(inst));
  } catch (err) {
    req.log.error({ err }, "Update installment error");
    res.status(500).json({ error: "Erro interno" });
  }
});

export default router;
