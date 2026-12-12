import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { countEnvelopeBadges } from "@/server/esigning/count-envelope-badges";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: ["esigning", "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["esigning", "CREATE"],
  ["esigning", "READ"],
  ["esigning", "UPDATE"],
  ["esigning", "APPROVE"],
];

describe("the e-signing list counts", () => {
  it("follow the search, so the tabs agree with the list", async () => {
    const staff = await makeVaultUser("esign-search-counts", GRANTS);
    try {
      await createEnvelopeDraft(staff.ctx, { title: "Lantern board pack" });
      await createEnvelopeDraft(staff.ctx, { title: "Lantern share transfer" });
      await createEnvelopeDraft(staff.ctx, { title: "Orchid engagement letter" });

      const everything = await listEnvelopes(staff.ctx, {});
      expect(everything.counts.all).toBe(3);
      expect(everything.counts.draft).toBe(3);
      // Plain drafts no longer count as needing attention, and the dock badge agrees with the tab.
      expect(everything.counts.attn).toBe(0);
      expect((await countEnvelopeBadges(staff.ctx)).attention).toBe(everything.counts.attn);

      // One declined envelope: the tab and the badge both count it.
      const declined = await createEnvelopeDraft(staff.ctx, { title: "Harbour deed" });
      await db.esigningEnvelope.update({ where: { id: declined.envelopeId }, data: { status: "DECLINED" } });
      expect((await listEnvelopes(staff.ctx, {})).counts.attn).toBe(1);
      expect((await countEnvelopeBadges(staff.ctx)).attention).toBe(1);

      const searched = await listEnvelopes(staff.ctx, { q: "lantern" });
      expect(searched.total).toBe(2);
      expect(searched.counts.all).toBe(2);
      expect(searched.counts.draft).toBe(2);
      expect(searched.counts.done).toBe(0);

      const none = await listEnvelopes(staff.ctx, { q: "zzqqxx" });
      expect(none.total).toBe(0);
      expect(none.counts.all).toBe(0);

      // The counts follow the search, never the tab: another tab still shows the same counts.
      const otherTab = await listEnvelopes(staff.ctx, { q: "lantern", status: "done" });
      expect(otherTab.total).toBe(0);
      expect(otherTab.counts.all).toBe(2);
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  });
});
