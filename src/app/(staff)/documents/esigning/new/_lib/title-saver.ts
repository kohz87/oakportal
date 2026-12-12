// Saves a draft's title as the wizard's other saves do: busy while it runs, so the header note can tell it was saved.
import type { ActionResult } from "../../../../_shared/action-result";

export interface TitleSaverIo {
  save: (input: { envelopeId: string; title: string }) => Promise<ActionResult>;
  busy: (on: boolean) => void;
  fail: (message: string | null) => void;
  saved: (title: string) => void;
}

// One save runs at a time. A title typed while it runs is saved after it, so the last value is the one stored.
export function titleSaver(io: TitleSaverIo) {
  let wanted = "";
  let running = false;
  let failed = false;
  return async function saveTitle(envelopeId: string, title: string, stored: string): Promise<void> {
    wanted = title.trim();
    let current = stored.trim();
    if (running) return;
    if (wanted === current) {
      // The stored title was typed back after a failed save: the error no longer applies.
      if (failed) io.fail(null);
      failed = false;
      return;
    }
    running = true;
    failed = false;
    io.busy(true);
    io.fail(null);
    try {
      while (wanted !== current) {
        const next = wanted;
        const result = await io.save({ envelopeId, title: next });
        if (result.ok) {
          current = next;
          io.saved(next);
        } else if (wanted === next) {
          failed = true;
          io.fail(result.fieldErrors.title?.[0] ?? result.error);
          break;
        }
      }
    } catch {
      failed = true;
      io.fail("The title could not be saved. Try again.");
    } finally {
      running = false;
      io.busy(false);
    }
  };
}
