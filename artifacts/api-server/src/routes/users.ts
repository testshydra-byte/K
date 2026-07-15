import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, installmentsTable, systemConfigTable } from "@workspace/db";
import { eq, sql, and } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../middlewares/auth";
import { hashPassword } from "./auth";

const router = Router();

async function formatUserFull(user: any) {
  const paid = await db
    .select({ count: sql<number>`count(*)`, total: sql<number>`coalesce(sum(amount::numeric),0)` })
    .from(installmentsTable)
    .where(and(eq(installmentsTable.userId, user.id), eq(installmentsTable.status, "paid")));
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    turma: user.turma,
    avatarUrl: user.avatarUrl ?? null,
    isAdmin: user.isAdmin,
    points: user.points,
    paidCount: Number(paid[0]?.count ?? 0),
    totalContributed: Number(paid[0]?.total ?? 0),
  };
}

// GET /users - admin only
router.get("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const users = await db.select().from(usersTable).orderBy(usersTable.name);
    const formatted = await Promise.all(users.map(formatUserFull));
    res.json(formatted);
  } catch (err) {
    req.log.error({ err }, "List users error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /users - admin only
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  const { name, email, password, turma, isAdmin } = req.body;
  if (!name || !email || !password) {
    res.status(400).json({ error: "name, email, password required" });
    return;
  }
  try {
    const passwordHash = await hashPassword(password);
    const [user] = await db
      .insert(usersTable)
      .values({ name, email: email.toLowerCase(), passwordHash, turma: turma ?? "", isAdmin: !!isAdmin })
      .returning();

    // Auto-create installments for this user
    const [cfg] = await db.select().from(systemConfigTable).limit(1);
    const total = cfg?.totalInstallments ?? 10;
    const amount = Number(cfg?.monthlyAmount ?? 7.5);
    const installments = Array.from({ length: total }, (_, i) => {
      const due = new Date();
      due.setMonth(due.getMonth() + i);
      return {
        userId: user.id,
        number: i + 1,
        amount: String(amount),
        dueDate: due.toISOString().split("T")[0],
        status: "pending" as const,
      };
    });
    if (installments.length > 0) {
      await db.insert(installmentsTable).values(installments);
    }

    res.status(201).json(await formatUserFull(user));
  } catch (err: any) {
    if (err?.code === "23505") {
      res.status(409).json({ error: "Email already exists" });
      return;
    }
    req.log.error({ err }, "Create user error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /users/:id - admin only
router.patch("/:id", requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { name, email, turma, isAdmin, points } = req.body;
  try {
    const updates: Record<string, any> = {};
    if (name !== undefined) updates.name = name;
    if (email !== undefined) updates.email = email.toLowerCase();
    if (turma !== undefined) updates.turma = turma;
    if (isAdmin !== undefined) updates.isAdmin = isAdmin;
    if (points !== undefined) updates.points = points;

    const [user] = await db.update(usersTable).set(updates).where(eq(usersTable.id, id)).returning();
    if (!user) { res.status(404).json({ error: "User not found" }); return; }
    res.json(await formatUserFull(user));
  } catch (err) {
    req.log.error({ err }, "Update user error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /users/:id - admin only
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  try {
    await db.delete(usersTable).where(eq(usersTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Delete user error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
