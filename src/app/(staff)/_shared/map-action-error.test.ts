import { describe, expect, it, vi } from "vitest";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { mapActionError } from "./map-action-error";

describe("mapActionError", () => {
  it("keeps field errors from validation", () => {
    const result = mapActionError(new ValidationError("Some fields are invalid", { name: ["Required"] }));
    expect(result).toEqual({ ok: false, error: "Required", fieldErrors: { name: ["Required"] } });
  });
  it("shows the message of an app error", () => {
    expect(mapActionError(new NotFoundError("Company not found.")).error).toBe("Company not found.");
  });
  it("hides unknown errors behind a generic line", () => {
    const spy = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    const result = mapActionError(new Error("database password leaked"));
    expect(result.error).toMatch(/^Something went wrong\. Try again\. \(Reference [0-9a-f]{8}\)$/);
    expect(JSON.stringify(result)).not.toContain("leaked");
    spy.mockRestore();
  });
});
