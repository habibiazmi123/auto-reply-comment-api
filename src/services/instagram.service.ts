import axios from "axios";
import { env } from "../config/env";
import { AccountRepository } from "../repositories/account.repository";
import { decrypt, encrypt } from "../utils/encryption";

export class InstagramService {
  private accountRepository = new AccountRepository();

  async getAuthUrl(): Promise<string> {
    const params = new URLSearchParams({
      client_id: env.INSTAGRAM_CLIENT_ID,
      redirect_uri: env.INSTAGRAM_REDIRECT_URI,
      scope: "user_profile,user_media",
      response_type: "code",
    });

    return `https://api.instagram.com/oauth/autorize?${params.toString()}`;
  }

  async exchangeCodeForToken(code: string, userId: string) {
    try {
      const response = await axios.post("https://api.instagram.com/oauth/access_token", {
        client_id: env.INSTAGRAM_CLIENT_ID,
        client_secret: env.INSTAGRAM_CLIENT_SECRET,
        grant_type: "authorization_code",
        redirect_uri: env.INSTAGRAM_REDIRECT_URI,
        code,
      });

      const { access_token, user_id } = response.data;

      // Get user profile
      const profileResponse = await axios.get(`https://graph.instagram.com/me?fields=id,username&access_token=${access_token}`);

      const encryptedToken = encrypt(access_token);

      const account = await this.accountRepository.create({
        userId,
        provider: "instagram",
        externalId: user_id,
        username: profileResponse.data.username,
        accessToken: JSON.stringify(encryptedToken),
        metadata: { profile: profileResponse.data },
      });

      return account;
    } catch (error) {
      throw new Error("Failed to exchange code for token");
    }
  }

  async fetchUserPosts(accountId: string) {
    const account = await this.accountRepository.findById(accountId);
    if (!account) throw new Error("Account not found");

    const tokenData = JSON.parse(account.accessToken);
    const accessToken = decrypt(tokenData.encryptedData, tokenData.iv, tokenData.tag);

    try {
      const response = await axios.get(
        `https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,permalink,timestamp&access_token=${accessToken}`,
      );

      return response.data.data;
    } catch (error) {
      throw new Error("Failed to fetch Instagram posts");
    }
  }

  async fetchComments(postId: string, accessToken: string) {
    try {
      const response = await axios.get(
        `https://graph.instagram.com/${postId}/comments?fields=id,text,username,timestamp&access_token=${accessToken}`,
      );

      return response.data.data;
    } catch (error) {
      console.error("Failed to fetch comments:", error);
      return [];
    }
  }

  async replyToComment(commentId: string, replyText: string, accessToken: string) {
    try {
      const response = await axios.post(
        `https://graph.instagram.com/${commentId}/replies`,
        { message: replyText },
        { params: { access_token: accessToken } },
      );

      return response.data;
    } catch (error) {
      throw new Error("Failed to reply to comment");
    }
  }
}
