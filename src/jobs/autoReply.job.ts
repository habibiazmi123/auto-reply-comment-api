import cron from "node-cron";
import { YouTubeService } from "./../services/youtube.service";
import { InstagramService } from "./../services/instagram.service";
import { db } from "../config/database";
import { accounts, comments, contents, replies, templates } from "../db/schema";
import { and, eq } from "drizzle-orm";
import { GeminiService } from "../services/gemini.service";
import { env } from "../config/env";

export class AutoReplyJob {
  private instagramService = new InstagramService();
  private youtubeService = new YouTubeService();
  private geminiService = new GeminiService(env.GEMINI_API_KEY);

  constructor() {
    cron.schedule("*/10 * * * * *", () => {
      this.processComments();
    });
  }

  private async processComments() {
    try {
      console.log("Starting auto-reply job...");

      const activeAccounts = await db.select().from(accounts).where(eq(accounts.isActive, true));

      for (const account of activeAccounts) {
        await this.processAccountComments(account);
      }

      console.log("Starting auto-reply completed...");
    } catch (error) {
      console.error("Auto-reply job failed:", error);
    }
  }

  private async processAccountComments(account: any) {
    try {
      const accountContents = await db.select().from(contents).where(eq(contents.accountId, account.id));

      for (const content of accountContents) {
        await this.processContentComments(account, content);
      }
    } catch (error) {
      console.error(`Failed to process comments for account ${account.id}:`, error);
    }
  }

  private async processContentComments(account: any, content: any) {
    try {
      const accessToken = await this.youtubeService.getValidAccessToken(account);

      let newComments: any[] = [];

      if (account.provider === "instagram") {
        newComments = await this.instagramService.fetchComments(content.externalId, accessToken);
      } else if (account.provider === "youtube") {
        newComments = await this.youtubeService.fetchVideoComments(content.externalId, accessToken, 50);
      }

      for (const comment of newComments) {
        await this.processComment(content, comment, account, accessToken);
      }
    } catch (error) {
      console.error(`Failed to process content ${content.id} comments:`, error);
    }
  }

  private async processComment(content: any, comment: any, account: any, accessToken: string) {
    try {
      const existingComment = await db
        .select()
        .from(comments)
        .where(and(eq(comments.contentId, content.id), eq(comments.externalCommentId, comment.id)));

      if (existingComment.length > 0) {
        return;
      }

      const [newComment] = await db
        .insert(comments)
        .values({
          contentId: content.id,
          externalCommentId: comment.id,
          commenterName: comment.username || comment.authorDisplayName,
          text: comment.text || comment.textDisplay,
          metadata: { originalComment: comment },
        })
        .returning();

      const contentTemplate = await db.select().from(templates).where(eq(templates.contentId, content.id)).limit(1);

      let template = contentTemplate[0];

      if (!template) {
        const defaultTemplate = await db
          .select()
          .from(templates)
          .where(and(eq(templates.userId, account.userId), eq(templates.isDefault, true)))
          .limit(1);

        template = defaultTemplate[0];
      }

      if (!template) {
        console.log(`No template found for content ${content.id}`);
        return;
      }

      // const replyText = this.generateReplyText(template.templateText, {
      //   username: comment.username || comment.authorDisplayName,
      //   content_title: content.title,
      // });

      const replyText = await this.geminiService.generateText(`
        Generate exactly ONE short, friendly, and engaging YouTube reply. 
        Do not explain, do not give multiple options, and do not add translations. 
        Only output the reply text itself, nothing else.

        Content title: "${content.title}"
        Comment from ${newComment.commenterName}: "${newComment.text}"
      `);

      const [reply] = await db
        .insert(replies)
        .values({
          commentId: newComment.id,
          templateId: template.id,
          replyText,
          status: "pending",
          scheduledAt: new Date(Date.now() + (template.delayMinutes || 0) * 60000),
        })
        .returning();

      const fullReply = await db.query.replies.findFirst({
        where: eq(replies.id, reply.id),
        with: {
          comment: true,
        },
      });

      if (!template.delayMinutes || template.delayMinutes === 0) {
        await this.sendReply(fullReply, account, accessToken);
      }
    } catch (error) {
      console.error("Failed to process comment:", error);
    }
  }

  private async sendReply(reply: any, account: any, accessToken: string) {
    try {
      let externalReplyId: string | null = null;

      if (account.provider === "instagram") {
        // const response = await this.instagramService.replyToComment(reply.comment.externalCommentId, reply.replyText, accessToken);
        // externalReplyId = response.id;
      } else if (account.provider === "youtube") {
        const response = await this.youtubeService.replyToComment(reply.comment.externalCommentId, reply.replyText, accessToken);
        externalReplyId = response.id;
      }

      await db
        .update(replies)
        .set({
          status: "sent",
          externalReplyId,
          sentAt: new Date(),
        })
        .where(eq(replies.id, reply.id));

      await db
        .update(comments)
        .set({
          isReplied: true,
        })
        .where(eq(comments.id, reply.commentId));

      console.log(`Reply sent successfully for comment ${reply.commentId}`);
    } catch (error) {
      console.log(error);
      const e = error as Error;

      await db
        .update(replies)
        .set({
          status: "failed",
          errorMessage: e.message,
        })
        .where(eq(replies.id, reply.id));
    }
  }

  private generateReplyText(template: string, variables: Record<string, string>): string {
    let replyText = template;

    Object.entries(variables).forEach(([key, value]) => {
      const regex = new RegExp(`{${key}}`, "g");
      replyText = replyText.replace(regex, value || "");
    });

    return replyText;
  }
}
