import { beforeEach, describe, expect, it, vi } from "vitest";
import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { ValidationError } from "@/lib/errors";
import { setEsigningCcEmail } from "@/server/workspace-settings/set-esigning-cc-email";
import { setAlwaysCcAction } from "./set-always-cc-action";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: vi.fn(async () => ({ workspaceId: "ws-1" })) }));
vi.mock("@/server/workspace-settings/set-esigning-cc-email", () => ({ setEsigningCcEmail: vi.fn() }));

describe("setAlwaysCcAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the stored list and refreshes Setup", async () => {
    vi.mocked(setEsigningCcEmail).mockResolvedValue(["ops@example.com", "zz@example.com"]);
    const result = await setAlwaysCcAction({ email: "zz@example.com", always: true });
    expect(result).toEqual({ ok: true, emails: ["ops@example.com", "zz@example.com"] });
    expect(revalidatePath).toHaveBeenCalledWith("/setup/workspace");
  });

  it("returns the service's refusal", async () => {
    vi.mocked(setEsigningCcEmail).mockRejectedValue(new ValidationError("Use at most 10 addresses.", { emails: ["Use at most 10 addresses."] }));
    const result = await setAlwaysCcAction({ email: "zz@example.com", always: true });
    expect(result).toMatchObject({ ok: false, error: "Use at most 10 addresses.", fieldErrors: { emails: ["Use at most 10 addresses."] } });
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(requireCtx).toHaveBeenCalledTimes(1);
  });
});
