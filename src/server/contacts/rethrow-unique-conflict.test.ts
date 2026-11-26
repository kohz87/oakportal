import { describe, expect, it } from "vitest";
import { ConflictError } from "@/lib/errors";
import { rethrowUniqueConflict } from "./rethrow-unique-conflict";

describe("rethrowUniqueConflict", () => {
  it("maps a Prisma unique violation to a ConflictError", () => {
    expect(() => rethrowUniqueConflict({ code: "P2002" }, "Already there.")).toThrow(ConflictError);
  });

  it("rethrows anything else unchanged", () => {
    const other = new Error("boom");
    expect(() => rethrowUniqueConflict(other, "x")).toThrow(other);
    expect(() => rethrowUniqueConflict(null, "x")).toThrow();
  });
});
