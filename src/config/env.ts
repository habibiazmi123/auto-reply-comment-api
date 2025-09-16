import 'dotenv/config';
import z from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('3000'),
  DATABASE_URL: z.string(),
  JWT_SECRET: z.string(),
  JWT_REFRESH_SECRET: z.string(),
  ENCRYPTION_KEY: z.string().length(32),

  // Instagram OAuth
  INSTAGRAM_CLIENT_ID: z.string(),
  INSTAGRAM_CLIENT_SECRET: z.string(),
  INSTAGRAM_REDIRECT_URI: z.string(),

  // Youtube OAuth
  YOUTUBE_CLIENT_ID: z.string(),
  YOUTUBE_CLIENT_SECRET: z.string(),
  YOUTUBE_REDIRECT_URI: z.string(),

  // REDIS
  REDIS_URL: z.string().optional(),

  // GEMINI
  GEMINI_API_KEY: z.string()
})

export const env = envSchema.parse(process.env)