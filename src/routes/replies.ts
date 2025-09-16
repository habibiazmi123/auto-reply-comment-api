import { Router } from "express";
import { authenticateToken, AuthRequest } from "../middleware/auth";
import { db } from "../config/database";
import { replies, comments, templates } from "../db/schema";
import { eq, desc, sql, and } from "drizzle-orm";

const router = Router();

router.use(authenticateToken);

router.get("/", async (req: AuthRequest, res, next) => {
  try {
    const userReplies = await db
      .select({
        reply: replies,
        comment: comments,
        template: templates,
      })
      .from(replies)
      .leftJoin(comments, eq(replies.commentId, comments.id))
      .leftJoin(templates, eq(replies.templateId, templates.id))
      .where(eq(templates.userId, req.user!.userId))
      .orderBy(desc(replies.createdAt));

    res.json({ replies: userReplies });
  } catch (error) {
    next(error);
  }
});

router.get("/stats", async (req: AuthRequest, res, next) => {
  try {
    // This would be more complex with proper aggregation queries
    const totalReplies = await db
      .select({ count: sql<number>`count(*)` })
      .from(replies)
      .leftJoin(templates, eq(replies.templateId, templates.id))
      .where(eq(templates.userId, req.user!.userId));

    const sentReplies = await db
      .select({ count: sql<number>`count(*)` })
      .from(replies)
      .leftJoin(templates, eq(replies.templateId, templates.id))
      .where(and(eq(templates.userId, req.user!.userId), eq(replies.status, "sent")));

    res.json({
      stats: {
        total: totalReplies[0]?.count || 0,
        sent: sentReplies[0]?.count || 0,
        pending: (totalReplies[0]?.count || 0) - (sentReplies[0]?.count || 0),
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
