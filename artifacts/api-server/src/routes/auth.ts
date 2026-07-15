import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, sessionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { randomBytes, scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { requireAuth } from "../middlewares/auth";

const scryptAsync = promisify(scrypt);
const router = Router();

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePassword(supplied: string, stored: string): Promise<boolean> {
  const [hashed, salt] = stored.split(".");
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
    email: user.email,
    turma: user.turma,
    avatarUrl: user.avatarUrl,
    isAdmin: user.isAdmin,
    points: user.points,
    paidCount: 0, // computed per-request in /me
    totalContributed: 0,
  };
}

// POST /auth/login
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Email and password required" });
    return;
  }
  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase())).limit(1);
    if (!user) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const valid = await comparePassword(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const token = generateToken();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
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
    res.status(500).json({ error: "Internal server error" });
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
    // compute paid count and total contributed
    const { installmentsTable } = await import("@workspace/db") as any;
    const { and: andOp, eq: eqOp, sql: sqlOp } = await import("drizzle-orm");
    const paid = await db
      .select({ count: sqlOp<number>`count(*)`, total: sqlOp<number>`coalesce(sum(amount::numeric),0)` })
      .from(installmentsTable)
      .where(andOp(eqOp(installmentsTable.userId, user.id), eqOp(installmentsTable.status, "paid")));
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
    res.status(400).json({ error: "currentPassword and newPassword required" });
    return;
  }
  try {
    const valid = await comparePassword(currentPassword, user.passwordHash);
    if (!valid) {
      res.status(400).json({ error: "Current password is incorrect" });
      return;
    }
    const newHash = await hashPassword(newPassword);
    await db.update(usersTable).set({ passwordHash: newHash }).where(eq(usersTable.id, user.id));
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Change password error");
    res.status(500).json({ error: "Internal server error" });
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
    res.status(500).json({ error: "Internal server error" });
  }
});

export { hashPassword };
export default router;
