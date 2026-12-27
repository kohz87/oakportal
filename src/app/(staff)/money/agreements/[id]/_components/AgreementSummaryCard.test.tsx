import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import type { AgreementView } from "@/server/agreements/to-agreement-view";
import { AgreementSummaryCard } from "./AgreementSummaryCard";

const VIEW = { status: "DRAFT", activatedAt: null, primaryCompanyName: "ZZ UX TEST Kopi", agreementDate: "2026-11-25", effectiveDate: null, termMonths: 12, entities: [], representatives: [{ id: "o1", name: "ZZ Ang", role: "DIRECTOR" }], signerOfficerIds: ["o1", "o2"] } as unknown as AgreementView;

// Regression: only the signers who are representatives too were listed.
it("names everybody who signs, representative or not, and says None only when nobody does", () => {
  const html = renderToStaticMarkup(<AgreementSummaryCard view={VIEW} people={{ representatives: [{ name: "ZZ Ang", role: "Nominee director" }, { name: "ZZ Chew", role: "" }], signers: ["ZZ Ang", "ZZ Bala"] }} />);
  expect(html).toContain("ZZ Ang, ZZ Bala");
  expect(html).toContain("ZZ Ang (Nominee director), ZZ Chew");
  expect(renderToStaticMarkup(<AgreementSummaryCard view={VIEW} people={{ representatives: [], signers: [] }} />).match(/None/g)!.length).toBeGreaterThanOrEqual(2);
});
