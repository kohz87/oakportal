import { requireCtx } from "@/lib/auth/require-ctx";
import { canHandToScore } from "@/server/score/can-hand-to-score";
import { HandToScoreButton, type HandToScoreButtonProps } from "./HandToScoreButton";

// The hand-to-Score button for a record page. Shows nothing unless the matching trigger is on and the person can use it.
export async function HandToScoreSlot(props: HandToScoreButtonProps) {
  const ctx = await requireCtx();
  if (!(await canHandToScore(ctx, props.kind))) return null;
  return <HandToScoreButton {...props} />;
}
