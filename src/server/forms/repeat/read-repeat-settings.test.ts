import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { readRepeatSettings } from "./read-repeat-settings";

describe("readRepeatSettings", () => {
  it("returns defaults for empty, null or array inputs", () => {
    const expected = { minItems: 1, maxItems: null, addLabel: "Add row", itemLabel: null, total: null };
    expect(readRepeatSettings({})).toEqual(expected);
    expect(readRepeatSettings(null)).toEqual(expected);
    expect(readRepeatSettings([])).toEqual(expected);
  });

  it("clamps minItems to 1..50, truncates decimals and ignores strings", () => {
    expect(readRepeatSettings({ repeatMinItems: 0 }).minItems).toBe(1);
    expect(readRepeatSettings({ repeatMinItems: 99 }).minItems).toBe(50);
    expect(readRepeatSettings({ repeatMinItems: 2.9 }).minItems).toBe(2);
    expect(readRepeatSettings({ repeatMinItems: "3" }).minItems).toBe(1);
  });

  it("lifts maxItems below minItems to minItems, clamps to 50 and treats non-numbers as null", () => {
    expect(readRepeatSettings({ repeatMinItems: 5, repeatMaxItems: 2 }).maxItems).toBe(5);
    expect(readRepeatSettings({ repeatMaxItems: 60 }).maxItems).toBe(50);
    expect(readRepeatSettings({ repeatMaxItems: "x" }).maxItems).toBeNull();
  });

  it("uses 'Add row' when repeatAddLabel is blank", () => {
    expect(readRepeatSettings({ repeatAddLabel: "   " }).addLabel).toBe("Add row");
    expect(readRepeatSettings({ repeatAddLabel: "Add director" }).addLabel).toBe("Add director");
  });

  it("builds total only when repeatTotalFieldKey is non-empty after trim", () => {
    expect(readRepeatSettings({ repeatTotalLabel: "Sum", repeatTotalTarget: 100 }).total).toBeNull();
    expect(readRepeatSettings({ repeatTotalFieldKey: "   " }).total).toBeNull();
    expect(readRepeatSettings({ repeatTotalFieldKey: " pct " }).total).toEqual({
      fieldKey: "pct",
      label: "Total",
      suffix: "",
      target: null,
    });
  });

  it("cuts total suffix to 10 characters and rejects non-finite or non-positive targets", () => {
    expect(
      readRepeatSettings({
        repeatTotalFieldKey: "pct",
        repeatTotalLabel: "Ownership",
        repeatTotalSuffix: "% (maximum allowed)",
        repeatTotalTarget: 100,
      }).total,
    ).toEqual({
      fieldKey: "pct",
      label: "Ownership",
      suffix: "% (maximum",
      target: 100,
    });
    expect(readRepeatSettings({ repeatTotalFieldKey: "pct", repeatTotalTarget: NaN }).total?.target).toBeNull();
    expect(readRepeatSettings({ repeatTotalFieldKey: "pct", repeatTotalTarget: Infinity }).total?.target).toBeNull();
    expect(readRepeatSettings({ repeatTotalFieldKey: "pct", repeatTotalTarget: 0 }).total?.target).toBeNull();
  });

  it("always keeps 1 <= minItems <= (maxItems ?? 50) <= 50", () => {
    fc.assert(
      fc.property(fc.anything(), fc.anything(), (repeatMinItems, repeatMaxItems) => {
        const settings = readRepeatSettings({ repeatMinItems, repeatMaxItems });
        expect(settings.minItems).toBeGreaterThanOrEqual(1);
        expect(settings.minItems).toBeLessThanOrEqual(50);
        const upper = settings.maxItems ?? 50;
        expect(upper).toBeGreaterThanOrEqual(settings.minItems);
        expect(upper).toBeLessThanOrEqual(50);
      }),
    );
  });
});
