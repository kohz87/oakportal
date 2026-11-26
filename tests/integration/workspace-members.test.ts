import "./load-test-env";
import { describe, expect, it } from "vitest";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

describe("listWorkspaceMembers", () => {
  it("lists only active members of the workspace, sorted by name, with their role", async () => {
    const ws = await makeWorkspace("members");
    const otherWs = await makeWorkspace("members-other");
    const roleA = await makeRole(ws.id, []);
    const roleB = await makeRole(ws.id, []);
    const meiLing = await makeUser({ name: "Mei Ling Tan" });
    const arjun = await makeUser({ name: "Arjun Nair" });
    const disabled = await makeUser({ name: "Daniel Koh", status: "DISABLED" });
    const outsider = await makeUser({ name: "Zed Outsider" });
    await makeMembership(meiLing.id, ws.id, roleA.id);
    await makeMembership(arjun.id, ws.id, roleB.id);
    await makeMembership(disabled.id, ws.id, roleA.id);
    const outsiderRole = await makeRole(otherWs.id, []);
    await makeMembership(outsider.id, otherWs.id, outsiderRole.id);

    const members = await listWorkspaceMembers(personCtx(meiLing.id, ws.id, roleA.id));

    expect(members).toEqual([
      { id: arjun.id, name: "Arjun Nair", email: arjun.email, roleName: roleB.name },
      { id: meiLing.id, name: "Mei Ling Tan", email: meiLing.email, roleName: roleA.name },
    ]);
  });
});
