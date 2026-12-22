import { TRIGGER_LIMITS } from "@/lib/score/build-trigger-body";

// The line Score reads first is the prefix and the instruction, and one line holds at most TRIGGER_LIMITS.detail characters.
export const SCORE_INSTRUCTION_PREFIX = "What Score should do: ";
export const SCORE_INSTRUCTION_MAX = TRIGGER_LIMITS.detail - SCORE_INSTRUCTION_PREFIX.length;
