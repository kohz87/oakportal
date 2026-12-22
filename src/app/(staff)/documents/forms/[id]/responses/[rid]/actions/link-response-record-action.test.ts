import { beforeEach, describe, expect, it, vi } from "vitest";
import { PermissionError } from "@/lib/errors";

const link = vi.fn();
const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath: (path: string) => revalidatePath(path) }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ userId: "u1" }) }));
vi.mock("@/app/(staff)/documents/forms/_lib/revalidate-forms", () => ({ revalidateForms: vi.fn() }));
vi.mock("@/server/forms/responses/link-response-record", () => ({ linkResponseRecord: (...args: unknown[]) => link(...args) }));

import { linkResponseRecordAction } from "./link-response-record-action";

beforeEach(() => {
  vi.clearAllMocks();
  link.mockResolvedValue({ changed: true, intakeLinked: false, intakeSkipped: true });
});

describe("linkResponseRecordAction", () => {
  it("sends only the side being changed, null included", async () => {
    await linkResponseRecordAction("f1", "s1", "company", "c1");
    await linkResponseRecordAction("f1", "s1", "contact", null);
    expect(link.mock.calls.map((call) => call[1])).toEqual([
      { submissionId: "s1", companyId: "c1" },
      { submissionId: "s1", contactId: null },
    ]);
  });

  it("passes on that intake was skipped, and refreshes the response", async () => {
    expect(await linkResponseRecordAction("f1", "s1", "company", "c1")).toEqual({ ok: true, changed: true, intakeLinked: false, intakeSkipped: true });
    expect(revalidatePath).toHaveBeenCalledWith("/documents/forms/f1/responses/s1");
  });

  it("returns a refusal as a message", async () => {
    link.mockRejectedValue(new PermissionError());
    expect(await linkResponseRecordAction("f1", "s1", "company", "c1")).toMatchObject({ ok: false, error: expect.any(String) });
  });
});
