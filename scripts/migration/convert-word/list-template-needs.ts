import type { Ctx } from "../../../src/lib/ctx/types";
import { getScopedDb } from "../../../src/lib/db/scoped";
import { countOpenRuns } from "../../../src/server/templates/switch/count-open-runs";
import { listTemplateUsers } from "../../../src/server/templates/switch/list-template-users";
import { isNamedByDraft } from "./is-named-by-draft";

// What still needs a Word template that was replaced, as codes: a letter of an agreement not signed yet, a document in a draft envelope, an
// automation (or a run of one under way), a preset, somebody's saved wizard draft, or a document that was started and not made yet.
export async function listTemplateNeeds(ctx: Ctx, templateId: string): Promise<string[]> {
  const db = getScopedDb(ctx);
  const [agreements, envelopes, unfinished, saved, users, runs] = await Promise.all([
    db.serviceAgreement.count({ where: { status: "DRAFT", generatedDocument: { templateId, deletedAt: null } } }),
    db.esigningEnvelopeDocument.count({ where: { generatedDocument: { templateId }, envelope: { status: "DRAFT", deletedAt: null } } }),
    db.documentGenerationBatchItem.count({ where: { templateId, status: { not: "GENERATED" }, generatedDocument: { status: "DRAFT", deletedAt: null }, batch: { deletedAt: null } } }),
    isNamedByDraft(ctx, templateId),
    listTemplateUsers(ctx, [templateId]),
    countOpenRuns(ctx, templateId),
  ]);
  const needs: [string, boolean][] = [
    ["OPEN_AGREEMENT", agreements > 0],
    ["DRAFT_ENVELOPE", envelopes > 0],
    ["AUTOMATION", users.steps.length > 0],
    ["AUTOMATION_RUN", runs > 0],
    ["PRESET", users.presets.length > 0],
    ["WIZARD_DRAFT", saved],
    ["UNFINISHED_DOCUMENT", unfinished > 0],
  ];
  return needs.flatMap(([code, found]) => (found ? [code] : []));
}
