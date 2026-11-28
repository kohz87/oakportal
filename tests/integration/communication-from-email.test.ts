import "./load-test-env";
import type { ProposedResult } from "@/lib/proposals/write-result";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { listCommunications } from "@/server/communication/list-communications";
import { logCommunication } from "@/server/communication/log-communication";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { getIntakeItem } from "@/server/intake/get-intake-item";
import { personCtx } from "./helpers/person-ctx";

describe("communication sender address", () => {
  it("stores the optional fromEmail and leaves it empty for a note", async () => {
    const ws = await makeWorkspace("comm-from-email");
    const role = await makeRole(ws.id, [["communication", "CREATE"], ["communication", "READ"]]);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    const company = await db.company.create({ data: { workspaceId: ws.id, uen: "201812345K", name: "Kopi Lane Holdings Pte. Ltd." } });
    await logCommunication(ctx, { companyId: company.id, channel: "EMAIL_CHANNEL", direction: "INBOUND", subject: "October statements", body: "Attached.", fromEmail: "ahmad@kopilane.example" });
    await logCommunication(ctx, { companyId: company.id, channel: "NOTE", direction: "OUTBOUND", body: "Called Joyce Lee." });
    const rows = await listCommunications(ctx, {});
    const email = rows.find((row) => row.channel === "EMAIL_CHANNEL");
    const note = rows.find((row) => row.channel === "NOTE");
    expect(email?.fromEmail).toBe("ahmad@kopilane.example");
    expect(note?.fromEmail).toBeNull();
  });

  it("trims and lower-cases the address so one sender is one address", async () => {
    const ws = await makeWorkspace("comm-from-email-case");
    const role = await makeRole(ws.id, [["communication", "CREATE"], ["communication", "READ"]]);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    const company = await db.company.create({ data: { workspaceId: ws.id, uen: "201812345K", name: "Kopi Lane Holdings Pte. Ltd." } });
    await logCommunication(ctx, { companyId: company.id, channel: "EMAIL_CHANNEL", direction: "INBOUND", body: "Attached.", fromEmail: "  Ahmad@KopiLane.Example " });
    expect((await listCommunications(ctx, {}))[0]?.fromEmail).toBe("ahmad@kopilane.example");
  });

  it("shows an agent-proposed sender address to the intake reviewer as a read-only line", async () => {
    const ws = await makeWorkspace("comm-from-email-intake");
    const role = await makeRole(ws.id, [["communication", "CREATE"], ["intake", "READ"]]);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    const company = await db.company.create({ data: { workspaceId: ws.id, uen: "201812345K", name: "Kopi Lane Holdings Pte. Ltd." } });
    const agent = { ...ctx, actor: "agent" as const, channel: "mcp" as const, actorName: "Score" };
    const proposal = await logCommunication(agent, { companyId: company.id, channel: "EMAIL_CHANNEL", direction: "INBOUND", body: "Attached.", fromEmail: "Ahmad@KopiLane.example" });
    const item = await getIntakeItem(ctx, { proposalId: (proposal as ProposedResult).proposalId });
    expect(item?.fields).toHaveLength(0);
    expect(item?.summary).toContainEqual({ label: "From (sender address)", value: "ahmad@kopilane.example" });
  });

  it("refuses an address that is not an email", async () => {
    const ws = await makeWorkspace("comm-from-email-bad");
    const role = await makeRole(ws.id, [["communication", "CREATE"]]);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    const company = await db.company.create({ data: { workspaceId: ws.id, uen: "201812345K", name: "Kopi Lane Holdings Pte. Ltd." } });
    await expect(logCommunication(ctx, { companyId: company.id, channel: "EMAIL_CHANNEL", direction: "INBOUND", body: "Hi", fromEmail: "not an email" })).rejects.toThrow();
  });
});
