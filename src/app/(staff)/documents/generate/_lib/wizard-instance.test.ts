import { expect, it } from "vitest";
import { wizardInstance } from "./wizard-instance";

const fresh = { n: 0, asked: "1", draft: null };
const again = (now: Parameters<typeof wizardInstance>[0], draft: string | null, own: string | null) => wizardInstance(now, { asked: now.asked + "+", draft }, own).n;

// Regression: starting the batch deletes its draft and has the page read again; the wizard then began anew, and how the sending went was gone with every way on.
it("a wizard stays when its page is read again: also once its batch was saved, or made and its draft is gone", () => {
  expect(again(fresh, null, null)).toBe(0);
  expect(again(fresh, "d1", "d1")).toBe(0);
  expect(again({ ...fresh, draft: "d1" }, "d1", "d1")).toBe(0);
  expect(wizardInstance(fresh, { asked: "1", draft: "d9" }, null)).toBe(fresh);
});

it("Generate documents pressed while a batch is open starts an empty one, and another draft its own", () => {
  expect(again(fresh, null, "d1")).toBe(1);
  expect(again({ ...fresh, draft: "d1" }, null, "d1")).toBe(1);
  expect(again({ ...fresh, draft: "d1" }, "d2", "d1")).toBe(1);
});
