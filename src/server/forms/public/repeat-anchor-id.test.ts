import { describe, expect, it } from "vitest";
import { publicFieldId } from "@/app/(public)/f/[publicId]/_components/public-field-id";
import { repeatAnchorId } from "./repeat-anchor-id";

describe("repeatAnchorId", () => {
  it("matches the id the page gives the section", () => {
    expect(repeatAnchorId("dirs")).toBe(publicFieldId("rep-dirs"));
  });

  it("sanitises a key with other characters", () => {
    expect(repeatAnchorId("dirs one.two")).toBe(publicFieldId("rep-dirs one.two"));
    expect(repeatAnchorId("dirs one.two")).not.toContain(" ");
  });

  it("adds the entry number", () => {
    expect(repeatAnchorId("dirs", 2)).toBe(publicFieldId("rep-dirs") + "-2");
  });
});
