import { Router } from "express";
import { db } from "@workspace/db";
import { systemConfigTable } from "@workspace/db";
import { requireAuth, requireAdmin } from "../middlewares/auth";

const router = Router();

function formatConfig(c: any) {
  return {
    id: c.id,
    monthlyAmount: Number(c.monthlyAmount),
    totalInstallments: c.totalInstallments,
    updatedAt: c.updatedAt.toISOString(),
  };
}

// GET /config
router.get("/", requireAuth, async (req, res) => {
  try {
    const [cfg] = await db.select().from(systemConfigTable).limit(1);
    if (!cfg) {
      res.json({ id: 1, monthlyAmount: 7.5, totalInstallments: 10, updatedAt: new Date().toISOString() });
      return;
    }
    res.json(formatConfig(cfg));
  } catch (err) {
    req.log.error({ err }, "Get config error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /config
router.put("/", requireAuth, requireAdmin, async (req, res) => {
  const { monthlyAmount, totalInstallments } = req.body;
  if (!monthlyAmount || !totalInstallments) {
    res.status(400).json({ error: "monthlyAmount and totalInstallments required" });
    return;
  }
  try {
    const [existing] = await db.select().from(systemConfigTable).limit(1);
    let cfg;
    if (existing) {
      [cfg] = await db
        .update(systemConfigTable)
        .set({ monthlyAmount: String(monthlyAmount), totalInstallments: Number(totalInstallments), updatedAt: new Date() })
        .returning();
    } else {
      [cfg] = await db
        .insert(systemConfigTable)
        .values({ monthlyAmount: String(monthlyAmount), totalInstallments: Number(totalInstallments) })
        .returning();
    }
    res.json(formatConfig(cfg));
  } catch (err) {
    req.log.error({ err }, "Update config error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
