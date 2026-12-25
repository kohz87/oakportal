import type { FormField } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { timeOfId } from "@/lib/ids/time-of-id";
import { isBlankAnswer } from "@/server/forms/is-blank-answer";
import { questionsTouchedSince } from "./questions-touched-since";

// True when an answered question was changed after the person began: after their draft was started, or after the page they sent was opened (the
// submit token is made when the page is drawn, so it holds that time). The wording stored is then that of the sending, which they may not have
// seen, and the response carries a soft note. A token that says no time gives no flag; nobody is refused.
export async function maybeRewordedWhileAnswering(
  ctx: Ctx,
  input: { questions: readonly FormField[]; answers: Record<string, unknown>; draftStartedAt: Date | null; submitToken: string | null },
): Promise<boolean> {
  const times = [input.draftStartedAt, input.submitToken === null ? null : timeOfId(input.submitToken)].flatMap((time) => (time ? [time.getTime()] : []));
  if (times.length === 0) return false;
  const answered = input.questions.filter((field) => field.type !== "HIDDEN" && !isBlankAnswer(input.answers[field.key]));
  return (await questionsTouchedSince(ctx, { questions: answered, since: new Date(Math.min(...times)), answers: input.answers })).length > 0;
}
