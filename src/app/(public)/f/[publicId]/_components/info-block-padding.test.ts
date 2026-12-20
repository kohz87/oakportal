import { describe, expect, it } from "vitest";
import type { InfoBlock } from "@/server/forms/public/public-form-view";
import { infoBlockPadding } from "./info-block-padding";

const block = (padding: InfoBlock["padding"]) => ({ padding }) as InfoBlock;

describe("infoBlockPadding", () => {
  it("writes only the sides that are stored (a live block stores left and right only)", () => {
    expect(infoBlockPadding(block({ top: null, right: 24, bottom: null, left: 24 }))).toEqual({ paddingRight: 24, paddingLeft: 24 });
  });
  it("keeps a stored zero", () => {
    expect(infoBlockPadding(block({ top: 0, right: null, bottom: null, left: null }))).toEqual({ paddingTop: 0 });
  });
  it("is nothing when no side is stored", () => {
    expect(infoBlockPadding(block(null))).toBeUndefined();
    expect(infoBlockPadding(block({ top: null, right: null, bottom: null, left: null }))).toBeUndefined();
  });
});
