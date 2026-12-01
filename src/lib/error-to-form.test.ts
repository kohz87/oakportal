import { afterEach, describe, expect, it, vi } from "vitest";
import { errorToForm } from "./error-to-form";
import { ConflictError, ValidationError } from "./errors";
import { toVaultActionState } from "@/app/(staff)/documents/vault/_lib/to-vault-action-state";
import { toIntakeActionResult } from "@/app/(staff)/documents/intake/_lib/intake-action-result";
import { toCompanyActionState } from "@/app/(staff)/companies/_lib/to-company-action-state";
import { actionErrorState } from "@/app/(staff)/setup/_lib/action-error-state";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";

function captured(spy: { mock: { calls: unknown[][] } }): string {
  return spy.mock.calls.map((call: unknown[]) => String(call[0])).join("");
}

describe("errorToForm", () => {
  afterEach(() => vi.restoreAllMocks());

  it("keeps known messages and logs nothing", () => {
    const out = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    expect(errorToForm(new ConflictError("Already exists."), "x")).toMatchObject({ error: "Already exists.", known: true });
    const v = errorToForm(new ValidationError("Bad", { a: ["Required"] }), "x");
    expect(v).toMatchObject({ error: "Bad", fieldErrors: { a: ["Required"] }, isValidation: true });
    expect(out).not.toHaveBeenCalled();
  });

  it("a conflict on one field keeps that field's message, so the form can show it beside the input", () => {
    const clash = errorToForm(new ConflictError("Code taken.", { code: ["Code taken."] }), "x");
    expect(clash).toMatchObject({ error: "Code taken.", fieldErrors: { code: ["Code taken."] }, known: true });
    expect(errorToForm(new ConflictError("Plain clash."), "x").fieldErrors).toEqual({});
  });

  it("logs an unexpected error once, redacted, and shows a reference id", () => {
    const out = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    const err = new Error("Invalid call\n{ data: { email: 'mei.ling@kopilane.example', idNumber: 'S1234567D' } }");
    const mapped = errorToForm(err, "Test action failed");
    expect(out).toHaveBeenCalledTimes(1);
    const line = captured(out);
    expect(line).toContain(mapped.errorId);
    expect(line).not.toContain("kopilane");
    expect(line).not.toContain("S1234567D");
    expect(mapped.error).toBe("Something went wrong. Try again. (Reference " + mapped.errorId + ")");
    expect(mapped.error).not.toContain("kopilane");
  });

  it("every wrapper logs unexpected errors once and none rethrows", () => {
    const out = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    const boom = new Error("db down");
    toVaultActionState(boom);
    toIntakeActionResult(boom);
    toCompanyActionState(boom);
    actionErrorState(boom);
    mapActionError(boom);
    expect(out).toHaveBeenCalledTimes(5);
  });
});
