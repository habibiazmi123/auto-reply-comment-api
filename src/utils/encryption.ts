import crypto from "crypto";
import { env } from "../config/env";

const algorithm = "aes-256-gcm";
const key = Buffer.from(env.ENCRYPTION_KEY, "utf8");

export const encrypt = (text: string): { encryptedData: string; iv: string; tag: string } => {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(algorithm, key, iv);
  cipher.setAAD(Buffer.from("CumiDev"));

  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");
  const tag = cipher.getAuthTag();

  return {
    encryptedData: encrypted,
    iv: iv.toString("hex"),
    tag: tag.toString("hex"),
  };
};

export const decrypt = (encryptedData: string, iv: string, tag: string): string => {
  const decipher = crypto.createDecipheriv(algorithm, key, Buffer.from(iv, "hex"));
  decipher.setAAD(Buffer.from("CumiDev"));
  decipher.setAuthTag(Buffer.from(tag, "hex"));

  let decrypted = decipher.update(encryptedData, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
};
