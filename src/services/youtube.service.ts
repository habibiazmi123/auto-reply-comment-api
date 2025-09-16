import axios from "axios";
import { AccountRepository } from "../repositories/account.repository";
import { encrypt, decrypt } from "../utils/encryption";
import { env } from "../config/env";

export interface YouTubeComment {
  id: string;
  videoId: string;
  textDisplay: string;
  textOriginal: string;
  authorDisplayName: string;
  authorProfileImageUrl: string;
  authorChannelUrl: string;
  authorChannelId: string;
  publishedAt: string;
  updatedAt: string;
  likeCount: number;
  totalReplyCount: number;
  canReply: boolean;
  parentId?: string;
  isReply: boolean;
}

export class YouTubeService {
  private accountRepository = new AccountRepository();
  private baseUrl = "https://www.googleapis.com/youtube/v3";

  async getAuthUrl(userId: string): Promise<string> {
    const params = new URLSearchParams({
      client_id: env.YOUTUBE_CLIENT_ID,
      redirect_uri: env.YOUTUBE_REDIRECT_URI,
      scope: ["https://www.googleapis.com/auth/youtube.readonly", "https://www.googleapis.com/auth/youtube.force-ssl"].join(" "),
      response_type: "code",
      access_type: "offline",
      prompt: "consent",
      state: userId,
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  async exchangeCodeForToken(code: string, userId: string) {
    try {
      const response = await axios.post("https://oauth2.googleapis.com/token", {
        client_id: env.YOUTUBE_CLIENT_ID,
        client_secret: env.YOUTUBE_CLIENT_SECRET,
        grant_type: "authorization_code",
        redirect_uri: env.YOUTUBE_REDIRECT_URI,
        code,
      });

      const { access_token, refresh_token, expires_in } = response.data;

      // Get channel info
      const channelResponse = await axios.get(`https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true&access_token=${access_token}`);

      const channel = channelResponse.data.items[0];
      const encryptedToken = encrypt(access_token);
      const encryptedRefreshToken = refresh_token ? encrypt(refresh_token) : null;

      const account = await this.accountRepository.create({
        userId,
        provider: "youtube",
        externalId: channel.id,
        username: channel.snippet.title,
        accessToken: JSON.stringify(encryptedToken),
        refreshToken: encryptedRefreshToken ? JSON.stringify(encryptedRefreshToken) : null,
        tokenExpiresAt: new Date(Date.now() + expires_in * 1000),
        metadata: { channel: channel.snippet },
      });

      return account;
    } catch (error) {
      throw new Error("Failed to exchange code for token");
    }
  }

  async fetchChannelVideos(accountId: string) {
    const account = await this.accountRepository.findById(accountId);
    if (!account) throw new Error("Account not found");

    const accessToken = await this.getValidAccessToken(account);

    try {
      const response = await axios.get(
        `${this.baseUrl}/search?part=snippet&channelId=${account.externalId}&type=video&maxResults=50&access_token=${accessToken}`,
      );

      return response.data.items;
    } catch (error) {
      throw new Error("Failed to fetch YouTube videos");
    }
  }

  async fetchVideoComments(videoId: string, accessToken: string, maxResults: number = 50, pageToken?: string): Promise<YouTubeComment[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/commentThreads`, {
        params: {
          part: "snippet,replies",
          videoId,
          maxResults,
          order: "time",
          textFormat: "plaintext",
          ...(pageToken && { pageToken }),
        },
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      const comments: YouTubeComment[] = [];

      response.data.items.forEach((thread: any) => {
        const topComment = thread.snippet.topLevelComment.snippet;

        comments.push({
          id: thread.snippet.topLevelComment.id,
          videoId: videoId,
          textDisplay: topComment.textDisplay,
          textOriginal: topComment.textOriginal,
          authorDisplayName: topComment.authorDisplayName,
          authorProfileImageUrl: topComment.authorProfileImageUrl,
          authorChannelUrl: topComment.authorChannelUrl,
          authorChannelId: topComment.authorChannelId.value,
          publishedAt: topComment.publishedAt,
          updatedAt: topComment.updatedAt,
          likeCount: topComment.likeCount,
          totalReplyCount: thread.snippet.totalReplyCount || 0,
          canReply: thread.snippet.canReply,
          isReply: false,
        });

        // if (thread.replies?.comments) {
        //   thread.replies.comments.forEach((reply: any) => {
        //     const replySnippet = reply.snippet;

        //     comments.push({
        //       id: reply.id,
        //       videoId: videoId,
        //       textDisplay: replySnippet.textDisplay,
        //       textOriginal: replySnippet.textOriginal,
        //       authorDisplayName: replySnippet.authorDisplayName,
        //       authorProfileImageUrl: replySnippet.authorProfileImageUrl,
        //       authorChannelUrl: replySnippet.authorChannelUrl,
        //       authorChannelId: replySnippet.authorChannelId.value,
        //       publishedAt: replySnippet.publishedAt,
        //       updatedAt: replySnippet.updatedAt,
        //       likeCount: replySnippet.likeCount,
        //       totalReplyCount: 0,
        //       canReply: replySnippet.canReply,
        //       parentId: replySnippet.parentId,
        //       isReply: true,
        //     });
        //   });
        // }
      });

      return comments;
    } catch (error) {
      return [];
    }
  }

  async replyToComment(commentId: string, text: string, accessToken: string) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/comments?part=snippet`,
        {
          snippet: {
            parentId: commentId,
            textOriginal: text,
          },
        },
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      );

      return response.data;
    } catch (error) {
      console.log(error);
      throw new Error("Failed to reply YouTube comments");
    }
  }

  async refreshAccessToken(account: any) {
    try {
      if (!account.refreshToken) {
        throw new Error("No refresh token available");
      }

      const refreshData = JSON.parse(account.refreshToken);
      const refreshToken = decrypt(refreshData.encryptedData, refreshData.iv, refreshData.tag);

      const response = await axios.post("https://oauth2.googleapis.com/token", {
        client_id: env.YOUTUBE_CLIENT_ID,
        client_secret: env.YOUTUBE_CLIENT_SECRET,
        grant_type: "refresh_token",
        refresh_token: refreshToken,
      });

      const { access_token, expires_in } = response.data;

      const encryptedToken = encrypt(access_token);

      await this.accountRepository.update(account.id, {
        accessToken: JSON.stringify(encryptedToken),
        tokenExpiresAt: new Date(Date.now() + expires_in * 1000),
      });

      return access_token;
    } catch (error) {
      throw new Error("Failed to refresh access token");
    }
  }

  async getValidAccessToken(account: any): Promise<string> {
    const tokenData = JSON.parse(account.accessToken);
    let accessToken = decrypt(tokenData.encryptedData, tokenData.iv, tokenData.tag);

    if (account.tokenExpiresAt && new Date(account.tokenExpiresAt) <= new Date()) {
      accessToken = await this.refreshAccessToken(account);
    }

    return accessToken;
  }
}
