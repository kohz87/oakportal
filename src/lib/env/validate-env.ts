import { existsSync } from "node:fs";
import { z } from "zod";
import { logger } from "@/lib/log/logger";
import { assertOakportalDatabaseUrl } from "@/lib/db/assert-oakportal-db";

const SESSION_SECRET_PLACEHOLDER = "change-me-32-bytes-min";
const ENCRYPTION_KEY_PATTERN = /^[0-9a-fA-F]{64}$/;
// The value shipped in .env.example. It is all zeros, so the all-zeros check covers it.
const ENCRYPTION_KEY_ALL_ZEROS = /^0+$/;
const DATABASE_URL_LABEL = "DATABASE_URL";

const databaseUrl = z
  .string({ error: "DATABASE_URL is not set" })
  .superRefine((value, ctx) => {
    try {
      assertOakportalDatabaseUrl(value, DATABASE_URL_LABEL);
    } catch (err) {
      ctx.addIssue({ code: "custom", message: err instanceof Error ? err.message : "DATABASE_URL is invalid" });
    }
  });

const sessionSecret = z
  .string({ error: "SESSION_SECRET is not set" })
  .min(32, { error: "SESSION_SECRET must be at least 32 characters" })
  .refine((value) => value !== SESSION_SECRET_PLACEHOLDER, {
    error: "SESSION_SECRET is still the example placeholder; generate a new one",
  });

const encryptionKey = z
  .string({ error: "ENCRYPTION_KEY is not set" })
  .regex(ENCRYPTION_KEY_PATTERN, { error: "ENCRYPTION_KEY must be 64 hex characters (openssl rand -hex 32)" })
  .refine((value) => !ENCRYPTION_KEY_ALL_ZEROS.test(value), {
    error: "ENCRYPTION_KEY must not be all zeros; generate a new one",
  });

const schema = z.object({
  DATABASE_URL: databaseUrl,
  SESSION_SECRET: sessionSecret,
  ENCRYPTION_KEY: encryptionKey,
  APP_SURFACE: z.enum(["staff", "public"], { error: "APP_SURFACE must be staff or public" }).optional(),
  MAIL_MODE: z.enum(["outbox", "smtp"], { error: "MAIL_MODE must be outbox or smtp" }).optional(),
  STORAGE_PATH: z.string().optional(),
  OAK_CHROME: z.string().optional(),
  APP_URL: z.url({ error: "APP_URL must be a full URL such as http://localhost:3100" }).optional(),
  APP_PUBLIC_URL: z.url({ error: "APP_PUBLIC_URL must be a full URL such as https://docs.example.com" }).optional(),
  COOKIE_SECURE: z.enum(["true", "false"], { error: "COOKIE_SECURE must be true or false" }).optional(),
  SCHEDULER_ENABLED: z.enum(["true", "false"], { error: "SCHEDULER_ENABLED must be true or false" }).optional(),
  OAKCLOUD_IMPORT_ENABLED: z.enum(["true", "false"], { error: "OAKCLOUD_IMPORT_ENABLED must be true or false" }).optional(),
  RESTORE_MAX_BYTES: z.string().regex(/^[1-9][0-9]{0,15}$/, { error: "RESTORE_MAX_BYTES must be a whole number of bytes" }).optional(),
  OAKCLOUD_IMPORT_MAX_BYTES: z.string().regex(/^[1-9][0-9]{0,15}$/, { error: "OAKCLOUD_IMPORT_MAX_BYTES must be a whole number of bytes" }).optional(),
});

// Checks the environment at startup. Empty values count as unset.
// Throws one Error that lists every problem. Secret values are never included in the message.
export function validateEnv(env: Record<string, string | undefined> = process.env): { ok: true } {
  const present = Object.fromEntries(Object.entries(env).filter(([, value]) => value !== ""));
  const result = schema.safeParse(present);
  if (result.success) {
    const chrome = present.OAK_CHROME?.trim();
    if (chrome && !existsSync(chrome)) {
      logger.warn("OAK_CHROME is set but no file exists at that path; PDF generation will fail. Set OAK_CHROME to a Chrome or Chromium binary.", { path: chrome });
    }
    return { ok: true };
  }

  const problems = result.error.issues.map((issue) => {
    const key = issue.path.length > 0 ? issue.path.map(String).join(".") : "environment";
    return `- ${key}: ${issue.message}`;
  });
  throw new Error(`Environment validation failed:\n${problems.join("\n")}`);
}
