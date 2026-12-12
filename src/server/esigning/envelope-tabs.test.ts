import { describe, expect, it } from "vitest";
import { TAB_STATUSES } from "./envelope-tabs";
import { countsByTab } from "./count-by-tab";
import { isEnvelopeTab } from "./is-envelope-tab";

describe("envelope tabs", () => {
  it("groups statuses into the six tabs", () => {
    expect(countsByTab({ DRAFT: 2, DECLINED: 1, SENT: 3, IN_PROGRESS: 4, COMPLETED: 5, VOIDED: 1, EXPIRED: 2 })).toEqual({
      all: 18,
      draft: 2,
      attn: 1,
      wait: 7,
      done: 5,
      void: 3,
    });
  });

  it("counts zero for missing statuses", () => {
    expect(countsByTab({})).toEqual({ all: 0, draft: 0, attn: 0, wait: 0, done: 0, void: 0 });
  });

  it("recognises tab keys and leaves every status out of them", () => {
    expect(isEnvelopeTab("wait")).toBe(true);
    expect(isEnvelopeTab("SENT")).toBe(false);
    expect(TAB_STATUSES.all).toBeNull();
  });
});
