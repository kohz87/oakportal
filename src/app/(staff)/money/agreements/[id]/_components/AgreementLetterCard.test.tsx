import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import type { LoadedAgreementView } from "@/server/agreements/load-agreement";
import { AgreementLetterCard } from "./AgreementLetterCard";

vi.mock("./GenerateLetterButton", () => ({ GenerateLetterButton: () => "RENDER" }));

// Regression: "Open the letter" opened an empty page before the letter was rendered.
it("offers the letter to open only once there is one, also when only its PDF is missing", () => {
  const show = (letterReady: boolean, letterHasText: boolean) => renderToStaticMarkup(<AgreementLetterCard view={{ id: "a1", status: "DRAFT", items: [], entities: [], generatedDocumentId: "g1", letterReady, letterHasText } as unknown as LoadedAgreementView} documents={[]} />);
  expect(show(false, false)).not.toContain("Open the letter");
  expect(show(false, true)).toContain("Open the letter");
  expect(show(true, true)).toContain("Open the letter");
});

// Regression: the page said "Not rendered" and knew nothing of the letter that was made for it in Generate documents, so it was made twice.
it("names what was made for the agreement in Generate documents, with a link and its status", () => {
  const view = { id: "a1", status: "DRAFT", items: [], entities: [], generatedDocumentId: "g1", letterReady: false, letterHasText: false } as unknown as LoadedAgreementView;
  const html = renderToStaticMarkup(<AgreementLetterCard view={view} documents={[{ id: "g7", title: "ZZ UX TEST Engagement letter", status: "FINALIZED", madeAt: "2026-12-28T00:00:00Z", isLetter: true, signed: null, envelope: { id: "e1", where: "In a draft envelope", lacksSigners: false } }]} />);
  expect(html).toContain("Made in Generate documents");
  expect(html).toContain('<a href="/documents/generated/g7">ZZ UX TEST Engagement letter</a>');
  expect(html).toContain("Finalised");
  expect(html).toContain("In a draft envelope");
  expect(renderToStaticMarkup(<AgreementLetterCard view={view} documents={[]} />)).not.toContain("Made in");
});
