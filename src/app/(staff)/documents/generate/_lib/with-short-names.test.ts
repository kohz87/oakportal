import { expect, it } from "vitest";
import { movedMessage } from "./moved-message";
import { withShortNames } from "./with-short-names";

// Regression, 28 Dec 2026: "changed in ZZ Letter for ZZ Kopi Look at it again".
it("a short name keeps the full stop its sentence ended with, and adds none inside one", () => {
  const names = ["ZZ Kopi Pte. Ltd.", "ZZ Kite Pte. Ltd.", "ZZ Reef LLP"];
  expect(withShortNames(movedMessage([], "ZZ Letter for ZZ Kopi Pte. Ltd."), names)).toBe("Something changed in ZZ Letter for ZZ Kopi. Look at it again before you generate.");
  expect(withShortNames("ZZ Kopi Pte. Ltd. has none for ZZ Reef LLP. ZZ Kite Pte. Ltd.: choose who", names)).toBe("ZZ Kopi has none for ZZ Reef. ZZ Kite: choose who");
  expect(withShortNames("Of ZZ Kopi Pte. Ltd.", ["ZZ Kopi Pte. Ltd.", "ZZ Kopi LLP"])).toBe("Of ZZ Kopi Pte. Ltd.");
});
