import { expect, it } from "vitest";
import { signatureBlockFields, type WizardSignatureBlock } from "./signature-block-fields";
import type { WizardField } from "./wizard-types";
import { withoutBlockFields } from "./without-block-fields";

it("whoever is chosen for a block takes the place of who signed on its lines, and of nobody else", () => {
  const rect = { x: 0.1, y: 0.2, width: 0.3, height: 0.05 };
  const block = { key: "b", documentId: "d1", who: "ZZ Mei Tan", personKey: null, page: 1, again: true, lines: [{ kind: "SIGNATURE", label: "Signature", page: 1, rect }] } as unknown as WizardSignatureBlock;
  const field = (key: string, more: object = {}) => ({ key, documentId: "d1", page: 1, signerId: "old", kind: "SIGNATURE", rect: { ...rect, x: rect.x + 0.00001 }, required: true, ...more }) as WizardField;
  const others = [field("page", { page: 2 }), field("paper", { documentId: "d2" }), field("kind", { kind: "NAME" }), field("place", { rect: { ...rect, y: 0.6 } })];
  const next = [...withoutBlockFields([field("mine"), ...others], block), ...signatureBlockFields(block, "new")];
  expect(next.map(({ key, signerId }) => (signerId === "new" ? "new" : key))).toEqual(["page", "paper", "kind", "place", "new"]);
});
