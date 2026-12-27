import fc from "fast-check";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { findPreview } from "./find-preview";
import { keepPreview } from "./keep-preview";
import { keptPreviews } from "./kept-previews";

vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: async () => undefined }));
const ctx = (userId: string) => ({ userId, workspaceId: "zz-ws" }) as Ctx;
const MB = 1024 * 1024;
// Only the size is looked at, so no memory is taken for it.
const pdf = (size: number) => ({ bytes: { byteLength: size } as Uint8Array, fileName: "ZZ.pdf" });
const HOURS = 60 * 60_000;

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  if (vi.isFakeTimers()) vi.runAllTimers();
  vi.useRealTimers();
});

// Regression: after ten minutes the browser could not save the PDF that was still on the screen, and the memory was given back only at the next preview.
it("is kept for two hours, and then let go by itself", async () => {
  const id = keepPreview(ctx("a"), "t1", pdf(1));
  vi.advanceTimersByTime(2 * HOURS - 1);
  expect((await findPreview(ctx("a"), "t1", id)).fileName).toBe("ZZ.pdf");
  vi.advanceTimersByTime(1);
  expect(keptPreviews.size).toBe(0);
  await expect(findPreview(ctx("a"), "t1", id)).rejects.toThrow("This PDF is no longer kept.");
});

it("never keeps the program from ending", () => {
  vi.useRealTimers();
  const id = keepPreview(ctx("a"), "t1", pdf(1));
  const { timer } = keptPreviews.get(id)!;
  expect(timer.hasRef()).toBe(false);
  clearTimeout(timer);
  keptPreviews.delete(id);
});

it("keeps the newest: five of each person, whatever others make, and 100 MB together", () => {
  let [full, heavy] = [0, 0];
  fc.assert(
    fc.property(fc.array(fc.record({ who: fc.constantFrom("a", "b", "c"), size: fc.oneof(fc.integer({ min: 1, max: 5 }), fc.integer({ min: 1, max: 60 })) }), { minLength: 10, maxLength: 30 }), (all) => {
      vi.runAllTimers();
      let kept: { id: string; who: string; size: number }[] = [];
      for (const { who, size } of all) {
        kept.push({ id: keepPreview(ctx(who), "t1", pdf(size * MB)), who, size });
        const theirs = kept.filter((one) => one.who === who);
        if (theirs.length > 5) (full += 1), (kept = kept.filter((one) => one !== theirs[0]));
        while (kept.reduce((sum, one) => sum + one.size, 0) > 100) (heavy += 1), kept.shift();
        expect([...keptPreviews.keys()]).toEqual(kept.map(({ id }) => id));
        // One timer for each that is kept, none for what is gone.
        expect(vi.getTimerCount()).toBe(kept.length);
      }
    }),
  );
  expect([full > 0, heavy > 0]).toEqual([true, true]);
});
