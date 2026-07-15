import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, installmentsTable } from "@workspace/db";
import { sql } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../middlewares/auth";

const router = Router();

// GET /dashboard/stats
router.get("/stats", requireAuth, requireAdmin, async (req, res) => {
  try {
    const [userStats] = await db
      .select({ totalUsers: sql<number>`count(*)` })
      .from(usersTable);

    const [instStats] = await db
      .select({
        totalCollected: sql<number>`coalesce(sum(amount::numeric) filter (where status = 'paid'), 0)`,
        totalExpected: sql<number>`coalesce(sum(amount::numeric), 0)`,
        defaultersCount: sql<number>`count(distinct user_id) filter (where status = 'overdue')`,
        paidThisMonth: sql<number>`count(*) filter (where status = 'paid' and date_trunc('month', paid_at) = date_trunc('month', now()))`,
        pendingCount: sql<number>`count(*) filter (where status = 'pending')`,
      })
      .from(installmentsTable);

    res.json({
      totalUsers: Number(userStats?.totalUsers ?? 0),
      totalCollected: Number(instStats?.totalCollected ?? 0),
      totalExpected: Number(instStats?.totalExpected ?? 0),
      defaultersCount: Number(instStats?.defaultersCount ?? 0),
      paidThisMonth: Number(instStats?.paidThisMonth ?? 0),
      pendingCount: Number(instStats?.pendingCount ?? 0),
    });
  } catch (err) {
    req.log.error({ err }, "Get dashboard stats error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
