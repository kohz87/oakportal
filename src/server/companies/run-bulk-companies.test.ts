import { describe, expect, it } from "vitest";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { runBulkCompanies } from "./run-bulk-companies";

describe("runBulkCompanies", () => {
  it("applies each distinct id once and counts them", async () => {
    const seen: string[] = [];
    const result = await runBulkCompanies(["a", "b", "a"], async (id) => void seen.push(id));
    expect(seen).toEqual(["a", "b"]);
    expect(result).toEqual({ done: 2, skipped: 0 });
  });

  it("skips a company that is not found and carries on", async () => {
    const result = await runBulkCompanies(["a", "gone", "c"], async (id) => {
      if (id === "gone") throw new NotFoundError("Company not found.");
    });
    expect(result).toEqual({ done: 2, skipped: 1 });
  });

  it("stops on any other error", async () => {
    await expect(
      runBulkCompanies(["a", "b"], async () => {
        throw new PermissionError("No.");
      }),
    ).rejects.toBeInstanceOf(PermissionError);
  });
});
