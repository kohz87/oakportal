import { describe, expect, it } from "vitest";
import { parseTaskShow } from "./task-show";

describe("parseTaskShow", () => {
  it("defaults to open", () => {
    expect(parseTaskShow(undefined)).toBe("open");
  });
  it("reads done and all", () => {
    expect(parseTaskShow("done")).toBe("done");
    expect(parseTaskShow("all")).toBe("all");
  });
  it("falls back to open for anything else", () => {
    expect(parseTaskShow("<script>")).toBe("open");
    expect(parseTaskShow("DONE")).toBe("open");
  });
});
