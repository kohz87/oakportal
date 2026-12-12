// The autosave queue for the signing page. Changes wait a short while, then go out as one save at a time. The latest
// answers always win: a change made while a save is in flight is sent after it. The revision goes up on every send.
import type { SigningAnswers } from "./signing-model";
import { draftFormBody } from "./draft-form-body";
import { hasUnsignedAnswers } from "./has-unsigned-answers";

// "reload": the server will not take a save from this page as it is: a newer save was made elsewhere, the code session ended,
// or the envelope closed. The queue sends nothing more.
export type SaveStatusValue = "idle" | "saving" | "saved" | "failed" | "reload";
export type SaveOutcome = "saved" | "failed" | "reload";
export type SendResult = { kind: "saved" } | { kind: "stale"; revision: number } | { kind: "failed" } | { kind: "reload" };

export interface SaveQueueState {
  status: SaveStatusValue;
  saved: SigningAnswers;
  revision: number;
  /** Answers of failed saves: the server may or may not hold them. */
  doubtful: string[];
}

export interface SaveQueue {
  /** Carries the count on from a restored copy that is ahead of the server's draft. */
  atLeast(revision: number): void;
  change(answers: SigningAnswers, immediate: boolean): void;
  flush(): Promise<SaveOutcome>;
  pause(): void;
  resume(): void;
}

export function createSaveQueue(options: {
  revision: number;
  saved: SigningAnswers;
  delayMs: number;
  send(body: URLSearchParams): Promise<SendResult>;
  onState(state: SaveQueueState): void;
}): SaveQueue {
  let latest = options.saved;
  let confirmed = options.saved;
  let revision = options.revision;
  let status: SaveStatusValue = "idle";
  let timer: ReturnType<typeof setTimeout> | null = null;
  let running: Promise<void> | null = null;
  let paused = false;
  let halted = false;
  let everSaved = false;
  // Answers sent in a save that failed: it may still have landed, so they go again even if changed back.
  const doubtful = new Set<string>();

  const report = (): void => options.onState({ status, saved: confirmed, revision, doubtful: [...doubtful] });
  const setStatus = (next: SaveStatusValue): void => {
    if (next === status) return;
    status = next;
    report();
  };
  const stopTimer = (): void => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };
  const unsaved = (): boolean => doubtful.size > 0 || hasUnsignedAnswers(latest, confirmed);
  // One request. The revision is raised before it goes out, whatever the answer.
  const send = async (snapshot: SigningAnswers): Promise<SendResult> => {
    revision += 1;
    // Told at once: the tab's copy must not look older than a save that may land after the page is gone.
    report();
    const body = draftFormBody(snapshot, confirmed, revision, doubtful);
    let result: SendResult;
    try {
      result = await options.send(body);
    } catch {
      result = { kind: "failed" };
    }
    if (result.kind === "saved") doubtful.clear();
    // A refused save (stale, or closed) was not stored, so only a failed one leaves a doubt.
    else if (result.kind === "failed") for (const key of body.keys()) if (key !== "revision") doubtful.add(key);
    return result;
  };
  // Sends until nothing unsaved is left, or a save fails. A failed save is not retried here; the next change or flush does that.
  const drain = async (): Promise<void> => {
    while (!paused && !halted && unsaved()) {
      setStatus("saving");
      const snapshot = latest;
      const result = await send(snapshot);
      if (result.kind === "failed") {
        setStatus("failed");
        return;
      }
      if (result.kind !== "saved") {
        // A newer save exists (or the page is closed to saves). After a reload, what was changed here is laid over the newer
        // draft.
        halted = true;
        if (result.kind === "stale") revision = result.revision;
        setStatus("reload");
        return;
      }
      confirmed = snapshot;
      everSaved = true;
      setStatus("saved");
    }
  };
  const run = (): Promise<void> => {
    if (running === null) {
      running = drain().finally(() => {
        running = null;
      });
    }
    return running;
  };
  const schedule = (delay: number): void => {
    stopTimer();
    timer = setTimeout(() => {
      timer = null;
      void run();
    }, delay);
  };

  return {
    atLeast(next) {
      revision = Math.max(revision, next);
    },
    change(answers, immediate) {
      latest = answers;
      stopTimer();
      if (halted) return;
      if (!unsaved()) {
        // Changed back before it was sent. A save in flight sets the status itself.
        if (running === null) setStatus(everSaved ? "saved" : "idle");
        return;
      }
      setStatus("saving");
      if (paused) return;
      if (immediate) void run();
      else schedule(options.delayMs);
    },
    async flush() {
      stopTimer();
      if (running !== null) await running;
      if (unsaved()) await run();
      if (halted) return "reload";
      return unsaved() ? "failed" : "saved";
    },
    pause() {
      paused = true;
      stopTimer();
    },
    resume() {
      paused = false;
      if (!halted && unsaved()) schedule(options.delayMs);
    },
  };
}
