import type { ScopedTx } from "@/lib/db/scoped-types";
import { ValidationError } from "@/lib/errors";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { linkedClash } from "@/lib/templates/own-fields/linked-clash";
import { readDefinitions } from "@/lib/templates/own-fields/read-definitions";
import { partialMap } from "@/lib/templates/partial-map";
import { liveTemplatesUsingPartial } from "../live-templates-using-partial";

// Refuses a new text of a section (doc) that asks for something under a name another section in one of its templates has for something else: one answer would stand for both. The templates are named.
export async function assertFieldsFit(tx: Pick<ScopedTx, "documentTemplate" | "templatePartial">, { name, doc }: { name: string; doc: unknown }): Promise<void> {
  if (readDefinitions(doc).length === 0) return;
  const users = await liveTemplatesUsingPartial(tx, name);
  if (users.length === 0) return;
  const [templates, stored] = await Promise.all([
    tx.documentTemplate.findMany({ where: { id: { in: users.map(({ id }) => id) } }, orderBy: { name: "asc" }, select: { name: true, contentJson: true } }),
    tx.templatePartial.findMany({ where: { deletedAt: null }, select: { name: true, contentJson: true } }),
  ]);
  const before = partialMap(stored);
  const after = partialMap(stored.map((one) => (one.name === name ? { name, contentJson: doc } : one)));
  for (const template of templates) {
    const clash = isTiptapNode(template.contentJson) && !linkedClash(template.contentJson, before) ? linkedClash(template.contentJson, after) : null;
    if (clash) throw new ValidationError("The template " + template.name + " would then have two sections that ask for " + clash + ". Remove the field here and make one with another name.");
  }
}
