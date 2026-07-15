import { Router } from "express";
import { db } from "@workspace/db";
import { notificationsTable, notificationReadsTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../middlewares/auth";

const router = Router();

// GET /notifications
router.get("/", requireAuth, async (req, res) => {
  const user = (req as any).user;
  try {
    const rows = await db
      .select({
        id: notificationsTable.id,
        title: notificationsTable.title,
        message: notificationsTable.message,
        createdAt: notificationsTable.createdAt,
        read: sql<boolean>`exists(select 1 from notification_reads where notification_id = ${notificationsTable.id} and user_id = ${user.id})`,
      })
      .from(notificationsTable)
      .orderBy(desc(notificationsTable.createdAt));

    res.json(
      rows.map((r) => ({
        id: r.id,
        title: r.title,
        message: r.message,
        createdAt: r.createdAt.toISOString(),
        read: Boolean(r.read),
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Get notifications error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /notifications — admin only
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  const { title, message } = req.body;
  if (!title || !message) {
    res.status(400).json({ error: "title and message required" });
    return;
  }
  try {
    const [notif] = await db.insert(notificationsTable).values({ title, message }).returning();
    res.status(201).json({
      id: notif.id,
      title: notif.title,
      message: notif.message,
      createdAt: notif.createdAt.toISOString(),
      read: false,
    });
  } catch (err) {
    req.log.error({ err }, "Create notification error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /notifications/:id/read
router.patch("/:id/read", requireAuth, async (req, res) => {
  const user = (req as any).user;
  const id = Number(req.params.id);
  try {
    await db
      .insert(notificationReadsTable)
      .values({ notificationId: id, userId: user.id })
      .onConflictDoNothing();
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Mark notification read error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
