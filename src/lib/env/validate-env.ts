import { z } from "zod";
import { assertOakportalDatabaseUrl } from "@/lib/db/assert-oakportal-db";
import { portNumber } from "./port-number";
import { parseScoreOrigin } from "@/lib/score/parse-score-origin";
import { LOG_LEVELS } from "@/lib/log/level-constants";

const SESSION_SECRET_PLACEHOLDER = "change-me-32-bytes-min";
const ENCRYPTION_KEY_PATTERN = /^[0-9a-fA-F]{64}$/;
// The value shipped in .env.example. It is all zeros, so the all-zeros check covers it.
const ENCRYPTION_KEY_ALL_ZEROS = /^0+$/;
// The lock has no heartbeat during the ACRA pause between datasets, so the pause stays well under the 15 minute lock expiry.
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

const logLevel = z.string().refine((v) => (LOG_LEVELS as readonly string[]).includes(v.trim().toLowerCase()), {
  error: `LOG_LEVEL must be one of ${LOG_LEVELS.join(", ")}`,
});

const schema = z.object({
  DATABASE_URL: databaseUrl,
  SESSION_SECRET: sessionSecret,
  ENCRYPTION_KEY: encryptionKey,
  APP_SURFACE: z.enum(["staff", "public"], { error: "APP_SURFACE must be staff or public" }).optional(),
  MAIL_MODE: z.enum(["outbox", "smtp"], { error: "MAIL_MODE must be outbox or smtp" }).optional(),
  STORAGE_PATH: z.string().optional(),
  OAK_CHROME: z.string().optional(),
  TRUST_PROXY: z.enum(["true", "false"], { error: "TRUST_PROXY must be true or false" }).optional(),
  MCP_ALLOW_LAN: z.enum(["true", "false"], { error: "MCP_ALLOW_LAN must be true or false" }).optional(),
  PORT: portNumber("PORT").optional(),
  PUBLIC_PORT: portNumber("PUBLIC_PORT").optional(),
  LOG_LEVEL: logLevel.optional(),
  APP_URL: z.url({ error: "APP_URL must be a full URL such as http://localhost:3100" }).optional(),
  APP_PUBLIC_URL: z.url({ error: "APP_PUBLIC_URL must be a full URL such as https://docs.example.com" }).optional(),
  APP_EXTRA_ORIGINS: z
    .string()
    .regex(/^\s*https?:\/\/[^\s,/]+\/?\s*(,\s*https?:\/\/[^\s,/]+\/?\s*)*$/, { error: "APP_EXTRA_ORIGINS must be full addresses such as http://portal.example.com:8443, separated by commas" })
    .optional(),
  SCORE_TRIGGER_ORIGINS: z
    .string()
    .refine((value) => value.split(",").every((entry) => entry.trim() === "" || parseScoreOrigin(entry) !== null), {
      error: "SCORE_TRIGGER_ORIGINS must be exact https origins such as https://10.1.1.199:8741, separated by commas (no path)",
    })
    .optional(),
  SCORE_PUBLIC_URL: z.url({ protocol: /^https?$/, error: "SCORE_PUBLIC_URL must be an http or https address such as https://10.1.1.199:8741" }).optional(),
  SCORE_CA_FILE: z.string().optional(),
  COOKIE_SECURE: z.enum(["true", "false"], { error: "COOKIE_SECURE must be true or false" }).optional(),
  SCHEDULER_ENABLED: z.enum(["true", "false"], { error: "SCHEDULER_ENABLED must be true or false" }).optional(),
  OAKCLOUD_IMPORT_ENABLED: z.enum(["true", "false"], { error: "OAKCLOUD_IMPORT_ENABLED must be true or false" }).optional(),
  RESTORE_MAX_BYTES: z.string().regex(/^[1-9][0-9]{0,15}$/, { error: "RESTORE_MAX_BYTES must be a whole number of bytes" }).optional(),
  ACRA_SYNC_SLEEP_MS: z
    .string()
    .regex(/^[0-9]{1,9}$/, { error: "ACRA_SYNC_SLEEP_MS must be a whole number of milliseconds (0 turns the pause between datasets off)" })
    .refine((value) => Number(value) <= 300_000, { error: "ACRA_SYNC_SLEEP_MS must be at most 300000 (5 minutes)" })
    .optional(),
  OAKCLOUD_IMPORT_MAX_BYTES: z.string().regex(/^[1-9][0-9]{0,15}$/, { error: "OAKCLOUD_IMPORT_MAX_BYTES must be a whole number of bytes" }).optional(),
});

// Checks the environment at startup. Empty values count as unset.
// Throws one Error that lists every problem. Secret values are never included in the message.
export function validateEnv(env: Record<string, string | undefined> = process.env): { ok: true } {
  const present = Object.fromEntries(Object.entries(env).filter(([, value]) => value !== ""));
  const result = schema.safeParse(present);
  // OAK_CHROME is only checked for being a string here: this file is also bundled for the edge middleware, so it cannot
  // touch the file system. A missing binary is reported once, clearly, by report-chrome-missing when a PDF is first made.
  if (result.success) return { ok: true };

  const problems = result.error.issues.map((issue) => {
    const key = issue.path.length > 0 ? issue.path.map(String).join(".") : "environment";
    return `- ${key}: ${issue.message}`;
  });
  throw new Error(`Environment validation failed:\n${problems.join("\n")}`);
}
