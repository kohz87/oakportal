import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import type { LoadedAgreementView } from "@/server/agreements/load-agreement";
import { AgreementLetterCard } from "./AgreementLetterCard";

vi.mock("./GenerateLetterButton", () => ({ GenerateLetterButton: () => "RENDER" }));

// Regression: "Open the letter" opened an empty page before the letter was rendered.
it("offers the letter to open only once there is one, also when only its PDF is missing", () => {
  const show = (letterReady: boolean, letterHasText: boolean) => renderToStaticMarkup(<AgreementLetterCard view={{ id: "a1", status: "DRAFT", items: [], entities: [], generatedDocumentId: "g1", letterReady, letterHasText } as unknown as LoadedAgreementView} />);
  expect(show(false, false)).not.toContain("Open the letter");
  expect(show(false, true)).toContain("Open the letter");
  expect(show(true, true)).toContain("Open the letter");
});
