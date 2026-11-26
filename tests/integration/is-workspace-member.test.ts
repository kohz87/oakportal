import "./load-test-env";
import { describe, expect, it } from "vitest";
import { isWorkspaceMember } from "@/lib/workspace/is-workspace-member";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

describe("isWorkspaceMember", () => {
  it("is true for an active member and false for outsiders and disabled users", async () => {
    const ws = await makeWorkspace("member-check");
    const other = await makeWorkspace("member-check-other");
    const role = await makeRole(ws.id, []);
    const otherRole = await makeRole(other.id, []);
    const member = await makeUser();
    const outsider = await makeUser();
    const disabled = await makeUser({ status: "DISABLED" });
    await makeMembership(member.id, ws.id, role.id);
    await makeMembership(outsider.id, other.id, otherRole.id);
    await makeMembership(disabled.id, ws.id, role.id);
    const ctx = personCtx(member.id, ws.id, role.id);
    expect(await isWorkspaceMember(ctx, member.id)).toBe(true);
    expect(await isWorkspaceMember(ctx, outsider.id)).toBe(false);
    expect(await isWorkspaceMember(ctx, disabled.id)).toBe(false);
  });
});
