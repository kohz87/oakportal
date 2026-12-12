import { describe, expect, it } from "vitest";
import { freeFieldRect } from "./free-field-rect";
import type { WizardField } from "./wizard-types";

const rect = { x: 0.1, y: 0.1, width: 0.2, height: 0.1 };
const field: WizardField = { key: "1", documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect, required: true, label: "" };

describe("freeFieldRect", () => {
  const at = { documentId: "d1", page: 1 };

  it("skips spots that cover a field, touch it or leave the page", () => {
    const spots = [rect, { ...rect, y: 0.2 }, { ...rect, x: 0.9 }, { ...rect, y: 0.5 }];
    expect(freeFieldRect([field], at, spots)).toEqual({ ...rect, y: 0.5 });
  });

  it("only looks at the fields on that page of that document", () => {
    expect(freeFieldRect([field], { documentId: "d1", page: 2 }, [rect])).toEqual(rect);
    expect(freeFieldRect([field], { documentId: "d2", page: 1 }, [rect])).toEqual(rect);
    expect(freeFieldRect([field], at, [rect])).toBeUndefined();
  });
});
