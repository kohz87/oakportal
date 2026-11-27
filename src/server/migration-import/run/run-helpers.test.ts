import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { asJsonValue } from "./as-json-value";
import { importFailureCode } from "./import-failure-code";
import { parseRunInput } from "./parse-run-input";

describe("run helpers", () => {
  it("names a failure with a short code and never with its text", () => {
    const backup = Object.assign(new Error("Wrong backup password for Kopi Lane"), { name: "BackupImportError" });
    expect(importFailureCode(backup)).toBe("backup_refused");
    expect(importFailureCode(Object.assign(new Error("disk full"), { code: "ENOSPC" }))).toBe("disk_error");
    expect(importFailureCode(new Error("password abc123"))).toBe("run_failed");
    expect(importFailureCode(null)).toBe("run_failed");
  });

  it("drops anything JSON cannot hold from a report", () => {
    expect(asJsonValue({ a: 1, b: undefined, c: [1, "x"] })).toEqual({ a: 1, c: [1, "x"] });
  });

  it("requires an import id and a password, and says so without echoing them", () => {
    expect(parseRunInput({ importId: "c1", password: "secret" })).toEqual({ importId: "c1", password: "secret" });
    let caught: unknown = null;
    try {
      parseRunInput({ importId: "c1", password: "" });
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(ValidationError);
    expect((caught as Error).message).not.toContain("secret");
  });
});
