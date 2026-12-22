import { z } from "zod";
import { SCORE_INSTRUCTION_MAX } from "@/lib/automations/score-instruction-limits";

// The choices of "What to hand to Score". "task_from_step:<n>" hands the task that the START_TASK step number n made. Steps are numbered
// from 1 on screen; they are stored from 0, so the runner reads position n - 1.
export const HAND_WHAT_CHOICES = ["company", "intake_item", "finalised_vault_copy"] as const;
export const TASK_FROM_STEP_PATTERN = /^task_from_step:([1-9][0-9]{0,2})$/;

const whatSchema = z.string().refine((what) => (HAND_WHAT_CHOICES as readonly string[]).includes(what) || TASK_FROM_STEP_PATTERN.test(what), {
  message: "Choose what to hand to Score.",
});

// The settings of Hand to Score. instruction is the first line Score reads. chosenCompanyId is written only by "Choose company" (for the run).
export const handToScoreConfigSchema = z.object({
  what: whatSchema,
  instruction: z.string().trim().min(1, "Say what Score should do.").max(SCORE_INSTRUCTION_MAX, "Keep the instruction to " + SCORE_INSTRUCTION_MAX + " characters or fewer."),
  chosenCompanyId: z.string().min(1).max(64).nullable().optional(),
});

export type HandToScoreConfig = z.infer<typeof handToScoreConfigSchema>;
