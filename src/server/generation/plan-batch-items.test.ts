import { describe, expect, it } from "vitest";
import { planBatchItems } from "./plan-batch-items";

describe("planBatchItems", () => {
  it("creates one numbered item per company and template", () => {
    const items = planBatchItems(
      [
        { id: "t1", name: "Notice of AGM", version: 2, sharePointRelativeFolderPath: null },
        { id: "t2", name: "Minutes of AGM", version: 1, sharePointRelativeFolderPath: null },
      ],
      [
        { id: "c1", name: "Kopi Lane Holdings Pte Ltd" },
        { id: "c2", name: "Harbourline Logistics Pte Ltd" },
      ],
      new Date("2026-11-27T02:00:00Z"),
    );
    expect(items.map((item) => item.displayOrder)).toEqual([0, 1, 2, 3]);
    expect(items[0].company.id).toBe("c1");
    expect(items[1].template.id).toBe("t2");
    expect(items[2].title).toBe("Notice of AGM - Harbourline Logistics - 27 Nov 2026");
  });
});

