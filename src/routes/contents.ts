import { Router } from "express";
import { authenticateToken, AuthRequest } from "../middleware/auth";
import { AccountRepository } from "../repositories/account.repository";
import { InstagramService } from "../services/instagram.service";
import { YouTubeService } from "../services/youtube.service";
import { db } from "../config/database";
import { contents } from "../db/schema";
import { eq } from "drizzle-orm";

const router = Router();
const accountRepository = new AccountRepository();
const instagramService = new InstagramService();
const youtubeService = new YouTubeService();

router.use(authenticateToken);

router.get("/sync/:accountId", async (req: AuthRequest, res, next) => {
  try {
    const accountId = req.params.accountId;
    const account = await accountRepository.findById(accountId);

    if (!account || account.userId !== req.user!.userId) {
      return res.status(404).json({ error: "Account not found" });
    }

    let contentData: any[] = [];

    if (account.provider === "instagram") {
      // contentData = await instagramService.fetchUserPosts(accountId);
      // // Store content in database
      // for (const post of contentData) {
      //   await db.insert(contents).values({
      //     accountId,
      //     externalId: post.id,
      //     type: 'post',
      //     title: post.caption?.substring(0, 500) || '',
      //     url: post.permalink,
      //     thumbnailUrl: post.media_url,
      //     metadata: { post }
      //   }).onConflictDoNothing();
      // }
    } else if (account.provider === "youtube") {
      contentData = await youtubeService.fetchChannelVideos(accountId);

      // Store content in database
      for (const video of contentData) {
        await db
          .insert(contents)
          .values({
            accountId,
            externalId: video.id.videoId,
            type: "video",
            title: video.snippet.title,
            description: video.snippet.description,
            url: `https://www.youtube.com/watch?v=${video.id.videoId}`,
            thumbnailUrl: video.snippet.thumbnails.default.url,
            metadata: { video },
          })
          .onConflictDoNothing();
      }
    }

    res.json({ message: "Content synced successfully", count: contentData.length });
  } catch (error) {
    next(error);
  }
});

router.get("/:accountId", async (req: AuthRequest, res, next) => {
  try {
    const accountId = req.params.accountId;
    const account = await accountRepository.findById(accountId);

    if (!account || account.userId !== req.user!.userId) {
      return res.status(404).json({ error: "Account not found" });
    }

    const userContents = await db.select().from(contents).where(eq(contents.accountId, accountId));
    res.json({ contents: userContents });
  } catch (error) {
    next(error);
  }
});

export default router;
