import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, installmentsTable, systemConfigTable } from "@workspace/db";
import { eq, sql, and } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../middlewares/auth";
import { hashPassword } from "./auth";

const router = Router();

function normalizeCpf(cpf: string): string {
  return cpf.replace(/\D/g, "");
}

async function formatUserFull(user: any) {
  const agg = await db
    .select({
      paidCount: sql<number>`count(*) filter (where status = 'paid')`,
      overdueCount: sql<number>`count(*) filter (where status = 'overdue')`,
      totalPaid: sql<number>`coalesce(sum(amount::numeric) filter (where status = 'paid'), 0)`,
    })
    .from(installmentsTable)
    .where(eq(installmentsTable.userId, user.id));

  return {
    id: user.id,
    name: user.name,
    cpf: user.cpf,
    rawPassword: user.rawPassword,
    turma: user.turma,
    avatarUrl: user.avatarUrl ?? null,
    isAdmin: user.isAdmin,
    points: user.points,
    paidCount: Number(agg[0]?.paidCount ?? 0),
    overdueCount: Number(agg[0]?.overdueCount ?? 0),
    totalContributed: Number(agg[0]?.totalPaid ?? 0),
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
    res.status(500).json({ error: "Erro interno" });
  }
});

// POST /users - admin only (cria usuário manualmente)
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  const { name, cpf, password, turma, isAdmin } = req.body;
  if (!name || !cpf || !password) {
    res.status(400).json({ error: "nome, CPF e senha são obrigatórios" });
    return;
  }
  try {
    const passwordHash = await hashPassword(password);
    const [user] = await db
      .insert(usersTable)
      .values({ name, cpf: normalizeCpf(cpf), passwordHash, rawPassword: password, turma: turma ?? "", isAdmin: !!isAdmin })
      .returning();

    // Auto-create installments only for non-admin members
    if (isAdmin) { res.status(201).json(await formatUserFull(user)); return; }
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
      res.status(409).json({ error: "CPF já cadastrado" });
      return;
    }
    req.log.error({ err }, "Create user error");
    res.status(500).json({ error: "Erro interno" });
  }
});

// PATCH /users/:id - admin only
router.patch("/:id", requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { name, cpf, turma, isAdmin, points, password } = req.body;
  try {
    const updates: Record<string, any> = {};
    if (name !== undefined) updates.name = name;
    if (cpf !== undefined) updates.cpf = normalizeCpf(cpf);
    if (turma !== undefined) updates.turma = turma;
    if (isAdmin !== undefined) updates.isAdmin = isAdmin;
    if (points !== undefined) updates.points = points;
    if (password !== undefined) {
      updates.passwordHash = await hashPassword(password);
      updates.rawPassword = password;
    }

    const [user] = await db.update(usersTable).set(updates).where(eq(usersTable.id, id)).returning();
    if (!user) { res.status(404).json({ error: "Usuário não encontrado" }); return; }
    res.json(await formatUserFull(user));
  } catch (err) {
    req.log.error({ err }, "Update user error");
    res.status(500).json({ error: "Erro interno" });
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
    res.status(500).json({ error: "Erro interno" });
  }
});

export default router;
