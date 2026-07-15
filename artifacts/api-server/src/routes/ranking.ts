import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { desc } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

// GET /ranking
router.get("/", requireAuth, async (req, res) => {
  try {
    const users = await db
      .select({
        id: usersTable.id,
        name: usersTable.name,
        avatarUrl: usersTable.avatarUrl,
        turma: usersTable.turma,
        points: usersTable.points,
      })
      .from(usersTable)
      .orderBy(desc(usersTable.points));

    const ranking = users.map((u, i) => ({
      userId: u.id,
      name: u.name,
      avatarUrl: u.avatarUrl ?? null,
      turma: u.turma,
      points: u.points,
      paidCount: Math.floor(u.points / 10),
      position: i + 1,
    }));

    res.json(ranking);
  } catch (err) {
    req.log.error({ err }, "Get ranking error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /ranking/top
router.get("/top", requireAuth, async (req, res) => {
  try {
    const users = await db
      .select({
        id: usersTable.id,
        name: usersTable.name,
        avatarUrl: usersTable.avatarUrl,
        turma: usersTable.turma,
        points: usersTable.points,
      })
      .from(usersTable)
      .orderBy(desc(usersTable.points))
      .limit(3);

    const ranking = users.map((u, i) => ({
      userId: u.id,
      name: u.name,
      avatarUrl: u.avatarUrl ?? null,
      turma: u.turma,
      points: u.points,
      paidCount: Math.floor(u.points / 10),
      position: i + 1,
    }));

    res.json(ranking);
  } catch (err) {
    req.log.error({ err }, "Get top ranking error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
