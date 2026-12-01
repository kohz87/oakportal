import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { givenNameOf } from "../../_home/given-name-of";
import type { ClientLinkItem } from "./load-client-link-items";

// The first name the client link would greet: the first signer still to sign on the first envelope (lowest signing step first,
// signers with no step after), or the first person the first document request went to. A recipient with the same name as the
// person looking at the preview is skipped, so a staff member is never greeted as the client. Empty when there is none, and the
// page then just says "Hello". The items were already read with the permission for their kind.
export async function loadClientLinkGreeting(ctx: Ctx, first: ClientLinkItem | undefined): Promise<string> {
  if (!first) return "";
  const scoped = getScopedDb(ctx);
  const id = first.key.slice(first.key.indexOf("-") + 1);
  const names =
    first.kind === "sign"
      ? await scoped.esigningEnvelopeRecipient.findMany({
          where: { envelopeId: id, type: "SIGNER", removedAt: null, signedAt: null },
          orderBy: [{ signingOrder: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }, { id: "asc" }],
          take: 10,
          select: { name: true },
        })
      : await scoped.documentRequestRecipient.findMany({ where: { requestId: id }, orderBy: [{ createdAt: "asc" }, { id: "asc" }], take: 10, select: { name: true } });
  const viewer = (ctx.actorName ?? "").trim().toLowerCase();
  const other = names.find((row) => row.name.trim().toLowerCase() !== viewer);
  return givenNameOf(other?.name);
}
