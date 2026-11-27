import { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { MERGE_CONTACTS_KEY } from "@/server/intake/appliers/agent-write-field-keys";
import { mergeContactsVersion } from "@/server/contacts/merge-contacts-version";
import { createAgentProposal } from "../propose";
import { defineMcpTool } from "../define-mcp-tool";

// Proposes merging duplicate contacts into a master. Nothing is merged until a person with contacts:delete approves it.
export const mergeContactsProposalTool = defineMcpTool({
  name: "merge_contacts_proposal",
  inputShape: {
    masterContactId: z.string().trim().min(1).max(64),
    sourceContactIds: z.array(z.string().trim().min(1).max(64)).min(1).max(20),
    matchingReasons: z.array(z.string().trim().min(1).max(200)).max(10).optional(),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "contacts", "read");
    if (args.sourceContactIds.includes(args.masterContactId)) throw new ValidationError("The master contact cannot also be merged away.");
    if (new Set(args.sourceContactIds).size !== args.sourceContactIds.length) throw new ValidationError("Each source contact can be listed once.");
    const ids = [args.masterContactId, ...args.sourceContactIds];
    const rows = await getScopedDb(ctx).contact.findMany({
      where: { id: { in: ids }, deletedAt: null },
      select: { id: true, fullName: true, corporateName: true, idNumberHash: true },
    });
    if (rows.length !== ids.length) throw new NotFoundError("A contact was not found.");
    const master = rows.find((row) => row.id === args.masterContactId);
    const moves = rows.some(
      (row) => row.id !== args.masterContactId && row.idNumberHash !== null && (master?.idNumberHash ?? null) !== row.idNumberHash,
    );
    if (moves) {
      throw new ValidationError("A source contact holds an ID number the master does not. A person must merge these from Contacts.");
    }
    const version = await mergeContactsVersion(getScopedDb(ctx), ids);
    const nameOf = (id: string) => {
      const row = rows.find((candidate) => candidate.id === id);
      return row?.fullName || row?.corporateName || "Contact";
    };
    const masterName = nameOf(args.masterContactId);
    const sourceNames = args.sourceContactIds.map(nameOf);
    return createAgentProposal(ctx, {
      resource: "contacts",
      title: "Merge contacts into " + masterName.slice(0, 180),
      summary: "Proposed merging " + sourceNames.length + " contact(s) into " + masterName.slice(0, 120),
      changes: {
        op: "mergeContacts",
        masterContactId: args.masterContactId,
        sourceContactIds: args.sourceContactIds,
        matchingReasons: args.matchingReasons ?? [],
        snapshot: { ids, version },
      },
      fields: [
        {
          fieldKey: MERGE_CONTACTS_KEY,
          label: "Merge into " + masterName.slice(0, 120) + " (the others are archived; no ID number moves)",
          incomingValue: { masterContactId: args.masterContactId, masterName, sourceContactIds: args.sourceContactIds, sourceNames },
        },
      ],
    });
  },
});
