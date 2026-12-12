import { z } from "zod";

// Never used outside development/test: production must supply a real secret.
const DEV_ONLY_SECRET = "dev-only-insecure-secret-change-me-32";

const schema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  AUTH_SECRET: z
    .string()
    .min(32, "AUTH_SECRET must be at least 32 characters; generate one with: openssl rand -base64 32"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

const nodeEnv = (process.env.NODE_ENV ?? "development") as "development" | "production" | "test";

export const env = schema.parse({
  DATABASE_URL: process.env.DATABASE_URL,
  AUTH_SECRET:
    process.env.AUTH_SECRET ??
    process.env.NEXTAUTH_SECRET ??
    (nodeEnv === "production" ? undefined : DEV_ONLY_SECRET),
  NODE_ENV: nodeEnv,
});
