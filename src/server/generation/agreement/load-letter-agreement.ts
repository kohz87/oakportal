import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import type { OakDocAgreement } from "@/lib/templates/oak-doc/oak-doc-agreement-types";
import { printsServices } from "@/lib/templates/agreement/prints-services";
import { applySections } from "@/lib/templates/sections/apply-sections";
import { holdsNodeType } from "@/lib/templates/sections/holds-node-type";
import { OAK_AGREEMENT } from "@/lib/templates/sections/oak-node-schemas";
import type { AgreementOf } from "./find-agreement-id";
import { loadOakDocAgreement } from "./load-oak-doc-agreement";

// The agreement a document of this Oakportal template prints, or undefined for a template that prints none. Refuses to make one without an
// agreement, as the Word letter does. decisions: which of its sections are on; the scopes of work are asked for only when one of these prints them.
export async function loadLetterAgreement(ctx: Ctx, input: { contentJson: unknown; decisions: readonly { id: string; on: boolean }[] } & AgreementOf): Promise<OakDocAgreement | undefined> {
  if (!isTiptapNode(input.contentJson) || !holdsNodeType(input.contentJson, OAK_AGREEMENT)) return undefined;
  const agreement = await loadOakDocAgreement(ctx, input, printsServices(applySections(input.contentJson, input.decisions)));
  if (!agreement) throw new ValidationError("This template prints an agreement's services, fees or companies, so it can only be made for an agreement. Start one in Money › Agreements, or choose one in Generate documents.");
  return agreement;
}
