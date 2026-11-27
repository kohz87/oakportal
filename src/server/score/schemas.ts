import { z } from "zod";
import { SCORE_TRIGGER_KINDS } from "@/lib/score/trigger-kinds";

export const HAND_KINDS = ["HAND_COMPANY", "OVERDUE_DEADLINES", "DECLINED_ENVELOPE", "INTAKE_ITEM", "PIPELINE_STEP", "VAULT_DOCUMENT"] as const;
export const SCORE_RESOURCES = ["companies", "deadlines", "esigning", "intake", "tasks", "vault", "ask"] as const;

const idText = z.string().trim().min(1).max(64);

export const saveScoreTriggerSchema = z.object({
  kind: z.enum(SCORE_TRIGGER_KINDS),
  triggerUrl: z.string().trim().min(1, "Enter the trigger address from Score.").max(500),
  // Blank keeps the saved secret when the address is unchanged. Any new value is checked before it is sealed.
  secret: z.string().trim().max(500).default(""),
  enabled: z.boolean(),
});

export const handToScoreSchema = z.object({
  kind: z.enum(HAND_KINDS),
  resource: z.enum(SCORE_RESOURCES),
  resourceId: idText.nullable().default(null),
});

export const askScoreSchema = z.object({
  question: z.string().trim().min(1, "Type a question first.").max(2000, "Keep the question under 2,000 characters."),
  pageContext: z.object({
    // A path on this app only: "//host" and "/\\host" would read as another host.
    path: z.string().trim().min(1).max(500).regex(/^\/(?![/\\])/, "Use a path on this app."),
    title: z.string().trim().max(200).default(""),
    companyId: idText.optional(),
  }),
});

export const listScoreJobsSchema = z.object({
  resource: z.enum(SCORE_RESOURCES).optional(),
  resourceId: idText.optional(),
});

export const kindOnlySchema = z.object({ kind: z.enum(SCORE_TRIGGER_KINDS) });
