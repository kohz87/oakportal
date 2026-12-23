import { expect, it } from "vitest";
import { fontKeyOf } from "./font-key-of";
import { nearestFont } from "./nearest-font";
import { nearestLetterSize } from "./nearest-letter-size";

it("a font we have not becomes the one most like it, and a size the nearest one text can have", () => {
  const near = { Arial: "arial", Arimo: "arial", Helvetica: "arial", "MS Sans Serif": "arial", "Comic Sans MS": "arial", Aptos: "calibri", "Calibri Light": "calibri", "Cambria Math": "cambria", Garamond: "times", "Times New Roman": "times", Constantia: "georgia" };
  for (const [name, key] of Object.entries(near)) expect([name, nearestFont(name)]).toEqual([name, key]);
  expect([fontKeyOf('"Times New Roman", serif'), fontKeyOf("Arial Black"), fontKeyOf("toString"), fontKeyOf("")]).toEqual(["times", null, null, null]);
  expect([5, 10.24, 10.25, 11, 72].map(nearestLetterSize)).toEqual([8, 10, 10.5, 11, 36]);
});
