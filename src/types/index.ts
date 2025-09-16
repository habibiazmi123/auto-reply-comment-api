import z from "zod";

export const ProviderEnum = z.enum(['instagram', 'youtube'])
export const ContentTypeEnum = z.enum(['post', 'video']);
export const ReplyStatusEnum = z.enum(['pending', 'sent', 'failed'])

export interface JWTPayload {
  userId: string;
  email: string;
}

export interface OAuthTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
}

export interface InstagramComment {
  id: string;
  text: string;
  username: string;
  timestamp: string;
}

export interface YoutubeComment {
  id: string;
  textDisplay: string;
  authorDisplayName: string;
  publishedAt: string;
}

export interface TemplateVariable {
  key: string;
  description: string;
  example: string;
}