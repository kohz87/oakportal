import { normalizeIdNumber } from "./normalize-id-number";

// Check-letter tables as published by the community write-ups of the algorithm (ICA publishes no official rule), for example
// https://box4.dev/en/singapore/nric-validator and http://gangasudhan.com/blog/2008/07/nric-fin-number-suffix-checker.html:
// weights 2,7,6,5,4,3,2; T and G add 4; S/T use JZIHGFEDCBA and F/G use XWUTRQPNMLK, indexed by sum mod 11.
// M-series FINs (issued from 2022): searched sources disagree on the offset and table order and ICA's own example
// is reported to fail the circulating rule, so the M table could not be confirmed. An M number is accepted when its shape
// is right (M, seven digits, a letter) and its check letter is not checked.
const WEIGHTS = [2, 7, 6, 5, 4, 3, 2];
const NRIC_LETTERS = "JZIHGFEDCBA";
const FIN_LETTERS = "XWUTRQPNMLK";
const SHAPE = /^([STFGM])(\d{7})([A-Z])$/;

// The ID type a Singapore NRIC / FIN number implies, or null when it is not one or its check letter is wrong
// (S1234567D is an NRIC; F1234567N and G1234567X are FINs; M-series numbers are FINs by shape only). Spaces, dashes and case are ignored.
export function checkNricFin(value: string): "NRIC" | "FIN" | null {
  const match = SHAPE.exec(normalizeIdNumber(value));
  if (!match) return null;
  const [, prefix, digits, letter] = match as unknown as [string, string, string, string];
  if (prefix === "M") return "FIN";
  let sum = [...digits].reduce((total, digit, index) => total + Number(digit) * WEIGHTS[index]!, 0);
  if (prefix === "T" || prefix === "G") sum += 4;
  const table = prefix === "S" || prefix === "T" ? NRIC_LETTERS : FIN_LETTERS;
  if (table.charAt(sum % 11) !== letter) return null;
  return prefix === "S" || prefix === "T" ? "NRIC" : "FIN";
}
