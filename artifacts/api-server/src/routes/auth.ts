import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, sessionsTable, installmentsTable, systemConfigTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { randomBytes, scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { requireAuth } from "../middlewares/auth";

const scryptAsync = promisify(scrypt);
const router = Router();

/** Normalize CPF: remove dots and dashes → "10519209303" */
function normalizeCpf(cpf: string): string {
  return cpf.replace(/\D/g, "");
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePassword(supplied: string, stored: string): Promise<boolean> {
  const [hashed, salt] = stored.split(".");
  if (!hashed || !salt) return false;
  const buf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  const hashedBuf = Buffer.from(hashed, "hex");
  return timingSafeEqual(buf, hashedBuf);
}

function generateToken(): string {
  return randomBytes(32).toString("hex");
}

function formatUser(user: any) {
  return {
    id: user.id,
    name: user.name,
    cpf: user.cpf,
    turma: user.turma,
    avatarUrl: user.avatarUrl,
    isAdmin: user.isAdmin,
    points: user.points,
    paidCount: 0,
    totalContributed: 0,
  };
}

// POST /auth/login — CPF + senha
router.post("/login", async (req, res) => {
  const { cpf, password } = req.body;
  if (!cpf || !password) {
    res.status(400).json({ error: "CPF e senha são obrigatórios" });
    return;
  }
  try {
    const normalized = normalizeCpf(cpf);
    const [user] = await db.select().from(usersTable).where(eq(usersTable.cpf, normalized)).limit(1);
    if (!user) {
      res.status(401).json({ error: "CPF ou senha inválidos" });
      return;
    }
    const valid = await comparePassword(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "CPF ou senha inválidos" });
      return;
    }
    const token = generateToken();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await db.insert(sessionsTable).values({ userId: user.id, token, expiresAt });
    res.cookie("hydra_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      expires: expiresAt,
      path: "/",
    });
    res.json({ user: formatUser(user) });
  } catch (err) {
    req.log.error({ err }, "Login error");
    res.status(500).json({ error: "Erro interno" });
  }
});

// POST /auth/signup — auto-cadastro
router.post("/signup", async (req, res) => {
  const { name, cpf, password, turma } = req.body;
  if (!name || !cpf || !password) {
    res.status(400).json({ error: "Nome, CPF e senha são obrigatórios" });
    return;
  }
  try {
    const normalized = normalizeCpf(cpf);
    const passwordHash = await hashPassword(password);
    const [user] = await db
      .insert(usersTable)
      .values({ name, cpf: normalized, passwordHash, rawPassword: password, turma: turma ?? "", isAdmin: false })
      .returning();

    // Auto-create installments only for non-admin members
    if (!user.isAdmin) {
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
    }

    // Auto-login
    const token = generateToken();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await db.insert(sessionsTable).values({ userId: user.id, token, expiresAt });
    res.cookie("hydra_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      expires: expiresAt,
      path: "/",
    });
    res.status(201).json({ user: formatUser(user) });
  } catch (err: any) {
    if (err?.code === "23505") {
      res.status(409).json({ error: "CPF já cadastrado" });
      return;
    }
    req.log.error({ err }, "Signup error");
    res.status(500).json({ error: "Erro interno" });
  }
});

// POST /auth/logout
router.post("/logout", requireAuth, async (req, res) => {
  const token = req.cookies?.["hydra_session"];
  if (token) {
    await db.delete(sessionsTable).where(eq(sessionsTable.token, token)).catch(() => {});
  }
  res.clearCookie("hydra_session", { path: "/" });
  res.json({ ok: true });
});

// GET /auth/me
router.get("/me", requireAuth, async (req, res) => {
  const user = (req as any).user;
  try {
    const paid = await db
      .select({ count: sql<number>`count(*)`, total: sql<number>`coalesce(sum(amount::numeric),0)` })
      .from(installmentsTable)
      .where(and(eq(installmentsTable.userId, user.id), eq(installmentsTable.status, "paid")));
    const paidCount = Number(paid[0]?.count ?? 0);
    const totalContributed = Number(paid[0]?.total ?? 0);
    res.json({ ...formatUser(user), paidCount, totalContributed });
  } catch {
    res.json({ ...formatUser(user), paidCount: 0, totalContributed: 0 });
  }
});

// PATCH /auth/password
router.patch("/password", requireAuth, async (req, res) => {
  const user = (req as any).user;
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    res.status(400).json({ error: "Senha atual e nova senha são obrigatórias" });
    return;
  }
  try {
    const valid = await comparePassword(currentPassword, user.passwordHash);
    if (!valid) {
      res.status(400).json({ error: "Senha atual incorreta" });
      return;
    }
    const newHash = await hashPassword(newPassword);
    await db.update(usersTable).set({ passwordHash: newHash, rawPassword: newPassword }).where(eq(usersTable.id, user.id));
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Change password error");
    res.status(500).json({ error: "Erro interno" });
  }
});

// PATCH /auth/profile
router.patch("/profile", requireAuth, async (req, res) => {
  const user = (req as any).user;
  const { name, turma, avatarUrl } = req.body;
  try {
    const [updated] = await db
      .update(usersTable)
      .set({ ...(name && { name }), ...(turma !== undefined && { turma }), ...(avatarUrl !== undefined && { avatarUrl }) })
      .where(eq(usersTable.id, user.id))
      .returning();
    res.json(formatUser(updated));
  } catch (err) {
    req.log.error({ err }, "Update profile error");
    res.status(500).json({ error: "Erro interno" });
  }
});

export default router;
