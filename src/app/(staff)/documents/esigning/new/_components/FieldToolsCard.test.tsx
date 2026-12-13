import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { WizardField } from "../_lib/wizard-types";
import { FieldToolsCard } from "./FieldToolsCard";

const signers = [["a", "Ana Lim"], ["b", "Ben Goh"]].map(([id, name]) => ({ id: id!, name: name!, role: "Director", email: "", address: "", contactId: null, officerId: null, group: "A" as const }));
const signature: WizardField = { key: "1", documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.05 }, required: true, label: "" };

describe("FieldToolsCard", () => {
  it("shows how many fields each signer has, who lacks a signature, and where fields overlap", () => {
    const html = renderToStaticMarkup(
      <FieldToolsCard tool={null} onTool={() => {}} signers={signers} activeSignerId="a" onActive={() => {}} fields={[signature]} overlaps={[{ message: "Lease, page 1: some fields overlap." }]} gaps={[]} problems={[]} />,
    );
    const [ana, ben] = html.split("Ben Goh");
    expect(ana).toContain("1 field");
    expect(ana).not.toContain("needs a signature</span>");
    expect(ben).toContain("0 fields");
    expect(ben).toContain("needs a signature</span>");
    expect(html).toContain("Lease, page 1: some fields overlap.");
    expect(html).not.toContain('aria-pressed="true" class="ftool');
  });
});
