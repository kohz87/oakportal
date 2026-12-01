import { z } from "zod";
import { SCORE_TRIGGER_KINDS, SCORE_WORK_KINDS } from "@/lib/score/trigger-kinds";

// The kinds that can be handed to Score are the work kinds; one list, so they cannot drift apart.
export const HAND_KINDS = SCORE_WORK_KINDS;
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
  // The id of a question that could not be sent, when the person chose Retry: the send reuses that question.
  retryId: idText.optional(),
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
  // Home's strip: leave out your own questions that already have an answer or that you cleared (nothing is being worked on).
  openOnly: z.boolean().optional(),
});

// Ask Score is not a work kind, so it cannot be the source or the target of a copy.
export const shareWorkTriggerSchema = z.object({ kind: z.enum(SCORE_WORK_KINDS) });

export const kindOnlySchema = z.object({ kind: z.enum(SCORE_TRIGGER_KINDS) });
