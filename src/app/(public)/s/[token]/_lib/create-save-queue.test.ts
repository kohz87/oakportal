import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSaveQueue, type SaveQueueState, type SendResult } from "./create-save-queue";
import type { SigningAnswers } from "./signing-model";

// Made-up picture data; the queue never decodes it.
const PNG = "data:image/png;base64,AAAA";
const EMPTY: SigningAnswers = { fields: {}, signature: "", initials: "" };
const withText = (text: string): SigningAnswers => ({ ...EMPTY, fields: { f1: text } });

// Lets pending promise callbacks run (the queue awaits its send).
async function settle(): Promise<void> {
  for (let i = 0; i < 10; i++) await Promise.resolve();
}

function setup(answer: (call: number) => Promise<SendResult> = () => Promise.resolve({ kind: "saved" })) {
  const sent: URLSearchParams[] = [];
  const states: SaveQueueState[] = [];
  const send = vi.fn((body: URLSearchParams) => {
    sent.push(body);
    return answer(sent.length);
  });
  const queue = createSaveQueue({ revision: 0, saved: EMPTY, delayMs: 1500, send, onState: (state) => states.push(state) });
  return { queue, send, sent, states };
}

describe("createSaveQueue", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("sends nothing before 1.5 seconds have passed", async () => {
    const { queue, send } = setup();
    queue.change(withText("a"), false);
    await vi.advanceTimersByTimeAsync(1499);
    expect(send).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("restarts the delay with each change", async () => {
    const { queue, sent } = setup();
    queue.change(withText("a"), false);
    await vi.advanceTimersByTimeAsync(1000);
    queue.change(withText("ab"), false);
    await vi.advanceTimersByTimeAsync(1000);
    expect(sent).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(500);
    expect(sent).toHaveLength(1);
    expect(sent[0]?.get("field-f1")).toBe("ab");
  });

  it("sends at once for an immediate change", async () => {
    const { queue, sent } = setup();
    queue.change({ ...EMPTY, signature: PNG }, true);
    expect(sent).toHaveLength(1);
    expect(sent[0]?.get("signature")).toBe(PNG);
  });

  it("keeps one save in flight at a time", async () => {
    let release: (result: SendResult) => void = () => undefined;
    const { queue, send } = setup(() => new Promise<SendResult>((resolve) => (release = resolve)));
    queue.change(withText("a"), true);
    queue.change(withText("b"), true);
    await settle();
    expect(send).toHaveBeenCalledTimes(1);
    release({ kind: "saved" });
    await settle();
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("sends after the one in flight only the latest answers", async () => {
    let release: (result: SendResult) => void = () => undefined;
    const { queue, sent } = setup((call) => (call === 1 ? new Promise<SendResult>((resolve) => (release = resolve)) : Promise.resolve({ kind: "saved" })));
    queue.change(withText("a"), true);
    queue.change(withText("b"), false);
    queue.change(withText("c"), false);
    release({ kind: "saved" });
    await settle();
    await vi.advanceTimersByTimeAsync(1500);
    expect(sent).toHaveLength(2);
    expect(sent[1]?.get("field-f1")).toBe("c");
  });

  it("raises the revision on every send, also after a failure", async () => {
    const { queue, sent } = setup((call) => Promise.resolve(call === 1 ? { kind: "failed" as const } : { kind: "saved" as const }));
    queue.change(withText("a"), true);
    await settle();
    await queue.flush();
    expect(sent.map((body) => body.get("revision"))).toEqual(["1", "2"]);
  });

  it("stops after a stale answer and asks for a reload, sending nothing more", async () => {
    const { queue, sent, states } = setup(() => Promise.resolve({ kind: "stale" as const, revision: 9 }));
    queue.change(withText("a"), true);
    await settle();
    queue.change(withText("ab"), true);
    await vi.advanceTimersByTimeAsync(5000);
    expect(await queue.flush()).toBe("reload");
    expect(sent).toHaveLength(1);
    // The tab's copy takes the server's revision, so what was typed here is laid over the newer draft after the reload.
    expect(states.at(-1)).toMatchObject({ status: "reload", revision: 9 });
  });

  it("sends again what a failed save carried, after it is changed back", async () => {
    const { queue, sent } = setup((call) => Promise.resolve(call === 1 ? { kind: "failed" as const } : { kind: "saved" as const }));
    queue.change(withText("a"), true);
    await settle();
    queue.change(withText(""), true);
    await settle();
    expect(sent).toHaveLength(2);
    expect(sent[1]?.get("field-f1")).toBe("");
  });

  it("reports the answers a failed save carried as in doubt, until a save goes through", async () => {
    const { queue, states } = setup((call) => Promise.resolve(call === 1 ? { kind: "failed" as const } : { kind: "saved" as const }));
    queue.change(withText("a"), true);
    await settle();
    expect(states.at(-1)).toMatchObject({ status: "failed", doubtful: ["field-f1"] });
    await queue.flush();
    expect(states.at(-1)).toMatchObject({ status: "saved", doubtful: [] });
  });

  it("leaves no doubt after a refused save, which the server did not store", async () => {
    const { queue, states } = setup(() => Promise.resolve({ kind: "stale" as const, revision: 9 }));
    queue.change(withText("a"), true);
    await settle();
    expect(states.at(-1)?.doubtful).toEqual([]);
  });

  // A restored copy can be ahead of the server's draft; a count that started lower could lose to the tab's own late save.
  it("counts on from a higher revision when told one, never from a lower one", async () => {
    const { queue, sent } = setup();
    queue.atLeast(8);
    queue.atLeast(3);
    queue.change(withText("a"), true);
    await settle();
    expect(sent[0]?.get("revision")).toBe("9");
  });

  it("does not retry a failed save by itself; flush sends it again", async () => {
    const { queue, sent, states } = setup((call) => Promise.resolve(call === 1 ? { kind: "failed" as const } : { kind: "saved" as const }));
    queue.change(withText("a"), true);
    await settle();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(sent).toHaveLength(1);
    expect(states.at(-1)?.status).toBe("failed");
    expect(await queue.flush()).toBe("saved");
    expect(sent).toHaveLength(2);
  });

  it("flush says no when the save fails, and yes when nothing is unsaved", async () => {
    const { queue } = setup(() => Promise.resolve({ kind: "failed" }));
    expect(await queue.flush()).toBe("saved");
    queue.change(withText("a"), false);
    expect(await queue.flush()).toBe("failed");
  });

  it("sends nothing while paused, and sends after resume", async () => {
    const { queue, send } = setup();
    queue.pause();
    queue.change(withText("a"), true);
    await vi.advanceTimersByTimeAsync(5000);
    expect(send).not.toHaveBeenCalled();
    queue.resume();
    await vi.advanceTimersByTimeAsync(1500);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("sends nothing when the answers are changed back to what was saved, and stops saying Saving…", async () => {
    const { queue, send, states } = setup();
    queue.change(withText("a"), false);
    queue.change(EMPTY, false);
    await vi.advanceTimersByTimeAsync(5000);
    expect(send).not.toHaveBeenCalled();
    expect(states.at(-1)?.status).toBe("idle");
  });

  it("goes back to Saved when a later change is taken back before it is sent", async () => {
    const { queue, states } = setup();
    queue.change(withText("a"), true);
    await settle();
    queue.change(withText("ab"), false);
    queue.change(withText("a"), false);
    expect(states.at(-1)?.status).toBe("saved");
  });

  // The tab's copy takes this revision. Were it told only after the answer, a save landing during a refused signing
  // would look newer than the copy and overwrite what was typed after it was sent.
  it("tells the new revision as soon as a save goes out", () => {
    const { queue, states } = setup(() => new Promise<SendResult>(() => undefined));
    queue.change(withText("a"), true);
    expect(states.at(-1)?.revision).toBe(1);
  });

  it("asks for a reload when the server will not take saves from this page", async () => {
    const { queue, states } = setup(() => Promise.resolve({ kind: "reload" }));
    queue.change(withText("a"), true);
    await settle();
    expect(states.at(-1)?.status).toBe("reload");
  });
});
