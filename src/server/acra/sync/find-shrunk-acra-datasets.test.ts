import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { ACRA_DATASET_ALLOWANCE, ACRA_DATASET_IDS, ACRA_MIN_KEPT_RATIO } from "./acra-sync-config";
import { findShrunkAcraDatasets } from "./find-shrunk-acra-datasets";
import { labelAcraDataset } from "./label-acra-dataset";

describe("findShrunkAcraDatasets", () => {
  it("finds every dataset that fell far below its own count, down to none kept", () => {
    expect(findShrunkAcraDatasets({ a: 40, b: 40, c: 40 }, { a: 40, b: 3, c: 40 })).toEqual([{ datasetId: "b", previous: 40, kept: 3 }]);
    expect(findShrunkAcraDatasets({ a: 40, b: 40, c: 40 }, { a: 0, b: 3, c: 40 })).toEqual([
      { datasetId: "a", previous: 40, kept: 0 },
      { datasetId: "b", previous: 40, kept: 3 },
    ]);
  });

  it("ignores a small loss, a tiny dataset, a growth, and a dataset with no count on file", () => {
    expect(findShrunkAcraDatasets({ a: 40 }, { a: 36 })).toEqual([]);
    expect(findShrunkAcraDatasets({ a: 8 }, { a: 0 })).toEqual([]);
    expect(findShrunkAcraDatasets({ a: 40 }, { a: 400 })).toEqual([]);
    expect(findShrunkAcraDatasets({}, { a: 0 })).toEqual([]);
    expect(findShrunkAcraDatasets({ a: "many", b: -3, c: null }, { a: 0, b: 0, c: 0 })).toEqual([]);
  });

  it("refuses a drop of more than the allowance that is also over the allowed share", () => {
    expect(findShrunkAcraDatasets({ a: 100 }, { a: 100 - ACRA_DATASET_ALLOWANCE - 1 })).not.toEqual([]);
    expect(findShrunkAcraDatasets({ a: 100 }, { a: 100 - ACRA_DATASET_ALLOWANCE })).toEqual([]);
    expect(findShrunkAcraDatasets({ a: 1000 }, { a: 950 })).toEqual([]);
  });

  // Property: a dataset is found exactly when it is under the share of its last count and more than the allowance below it.
  it("agrees with the rule for any counts", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 5000 }), fc.integer({ min: 0, max: 6000 }), (previous, kept) => {
        const found = findShrunkAcraDatasets({ x: previous }, { x: kept });
        const expected = previous > 0 && kept < previous * ACRA_MIN_KEPT_RATIO && previous - kept > ACRA_DATASET_ALLOWANCE;
        expect(found.length === 1).toBe(expected);
      }),
    );
  });
});

describe("labelAcraDataset", () => {
  it("names the datasets A to Z and Others", () => {
    expect(labelAcraDataset(ACRA_DATASET_IDS[0]!)).toBe("A");
    expect(labelAcraDataset(ACRA_DATASET_IDS[25]!)).toBe("Z");
    expect(labelAcraDataset(ACRA_DATASET_IDS[26]!)).toBe("Others");
    expect(labelAcraDataset("d_unknown")).toBe("d_unknown");
  });
});
