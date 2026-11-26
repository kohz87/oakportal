import { describe, expect, it } from "vitest";
import { withSearchParam } from "./with-search-param";

describe("withSearchParam", () => {
  it("sets a parameter on an empty query", () => {
    expect(withSearchParam("", "q", "Harbourline")).toBe("q=Harbourline");
  });

  it("keeps the other parameters when one is set", () => {
    expect(withSearchParam("view=table&status=OPEN", "q", "Kopi")).toBe("view=table&status=OPEN&q=Kopi");
  });

  it("replaces the value of an existing parameter in place", () => {
    expect(withSearchParam("q=old&view=table", "q", "new")).toBe("q=new&view=table");
  });

  it("removes the parameter for null, empty or blank values", () => {
    expect(withSearchParam("q=old&view=table", "q", null)).toBe("view=table");
    expect(withSearchParam("q=old&view=table", "q", "")).toBe("view=table");
    expect(withSearchParam("q=old&view=table", "q", "   ")).toBe("view=table");
  });

  it("trims the value before storing it", () => {
    expect(withSearchParam("", "q", "  Meranti  ")).toBe("q=Meranti");
  });

  it("accepts a leading question mark and encodes spaces", () => {
    expect(withSearchParam("?view=matrix", "owner", "Mei Ling Tan")).toBe("view=matrix&owner=Mei+Ling+Tan");
  });

  it("returns an empty string when the last parameter is removed", () => {
    expect(withSearchParam("q=x", "q", null)).toBe("");
  });
});
