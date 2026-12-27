import { isValidElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { signatureBlockFields, type WizardSignatureBlock } from "../_lib/signature-block-fields";
import type { WizardDocument, WizardSigner } from "../_lib/wizard-types";
import { SignatureBlocksCard } from "./SignatureBlocksCard";

const rect = { x: 0.1, y: 0.2, width: 0.3, height: 0.05 };
const block: WizardSignatureBlock = { key: "s|p|1", documentId: "d1", who: "ZZ Tan, Director", personKey: "contact:c1", page: 3, lines: [{ kind: "SIGNATURE", label: "Signature", page: 3, rect }, { kind: "DATE_SIGNED", label: "Date signed", page: 4, rect }] };
const documents = [{ envelopeDocumentId: "d1", name: "ZZ Resolution" }] as WizardDocument[];
const signers = [{ id: "s1", name: "ZZ Lim" }] as WizardSigner[];

describe("SignatureBlocksCard", () => {
  it("asks who signs each block nobody matches, by name, document and page", () => {
    const html = renderToStaticMarkup(<SignatureBlocksCard blocks={[block]} documents={documents} signers={signers} onAssign={() => {}} />);
    expect(html).toContain("ZZ Tan, Director (ZZ Resolution, page 3)");
    expect(html).toContain("Choose a signer");
    expect(renderToStaticMarkup(<SignatureBlocksCard blocks={[]} documents={documents} signers={signers} onAssign={() => {}} />)).toBe("");
  });

  it("hands over the block and the chosen signer, whose fields stand on each of its lines", () => {
    const onAssign = vi.fn();
    const find = (node: unknown): ReactElement<{ onChange: (event: unknown) => void }> | null => {
      if (Array.isArray(node)) return node.map(find).find((one) => one !== null) ?? null;
      if (!isValidElement<{ onChange?: unknown; children?: unknown }>(node)) return null;
      return node.props.onChange ? (node as never) : find(node.props.children);
    };
    find(SignatureBlocksCard({ blocks: [block], documents, signers, onAssign }))!.props.onChange({ currentTarget: { value: "s1" } });
    expect(onAssign).toHaveBeenCalledWith(block, "s1");
    expect(signatureBlockFields(block, "s1")).toMatchObject([
      { documentId: "d1", signerId: "s1", kind: "SIGNATURE", page: 3, rect },
      { documentId: "d1", signerId: "s1", kind: "DATE_SIGNED", page: 4, rect },
    ]);
  });
});
