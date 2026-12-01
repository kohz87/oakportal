import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { isProposed } from "@/lib/proposals/is-proposed";
import { createCalendar } from "@/server/calendar/create-calendar";
import { createServiceFamily } from "@/server/catalog/create-service-family";
import { logCommunication } from "@/server/communication/log-communication";
import { createTask } from "@/server/tasks/create-task";
import type { PermissionAction } from "@/generated/prisma/client";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, PermissionAction][] = [
  ["tasks", "CREATE"],
  ["calendar", "CREATE"],
  ["catalog", "CREATE"],
  ["communication", "CREATE"],
  ["companies", "READ"],
];

// Every service an agent calls answers one shape when it only proposes: { kind: "proposed", proposalId }, narrowed by isProposed.
describe("proposal result shape", () => {
  it("returns { kind: proposed, proposalId } from tasks, calendar, catalog and communication", async () => {
    const ws = await makeWorkspace("proposal-shape");
    const role = await makeRole(ws.id, GRANTS);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    const agent = { ...ctx, actor: "agent" as const, channel: "mcp" as const, actorName: "Score" };
    const company = await db.company.create({ data: { workspaceId: ws.id, uen: "201812345K", name: "Kopi Lane Holdings Pte. Ltd." } });

    const results = [
      await createTask(agent, { title: "From Score", internal: true }),
      await createCalendar(agent, { name: "Agent Calendar" }),
      await createServiceFamily(agent, { code: "ai", name: "Agent family" }),
      await logCommunication(agent, { companyId: company.id, channel: "EMAIL_CHANNEL", direction: "INBOUND", body: "Attached." }),
    ];
    for (const result of results) {
      expect(isProposed(result)).toBe(true);
      expect(Object.keys(result).sort()).toEqual(["kind", "proposalId"]);
    }
    const ids = results.map((r) => (isProposed(r) ? r.proposalId : ""));
    expect(await db.proposal.count({ where: { id: { in: ids }, status: "PENDING" } })).toBe(4);
  });
});
