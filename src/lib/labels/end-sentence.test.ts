import { expect, it } from "vitest";
import { movedMessage } from "@/app/(staff)/documents/generate/_lib/moved-message";
import { endSentence } from "./end-sentence";

// Regression, 28 Dec 2026: "... of ZZ Kopi Pte. Ltd.. You need access to Money".
it("a sentence that ends in a company's name has one full stop", () => {
  expect(endSentence("It is for ZZ Kopi Pte. Ltd.")).toBe("It is for ZZ Kopi Pte. Ltd.");
  expect(endSentence("It is for ZZ Kopi LLP")).toBe("It is for ZZ Kopi LLP.");
  expect(endSentence("Is it?")).toBe("Is it?");
  expect(movedMessage([], "ZZ Letter for ZZ Kopi Pte. Ltd.")).toBe("Something changed in ZZ Letter for ZZ Kopi Pte. Ltd. Look at it again before you generate.");
});
