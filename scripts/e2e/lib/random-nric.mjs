// A random NRIC (S prefix) with a correct check letter, so each e2e run creates a contact that doesn't clash with an earlier one.
const WEIGHTS = [2, 7, 6, 5, 4, 3, 2];
const LETTERS = "JZIHGFEDCBA";

export function randomNric() {
  const digits = Array.from({ length: 7 }, () => Math.floor(Math.random() * 10));
  const sum = digits.reduce((total, digit, index) => total + digit * WEIGHTS[index], 0);
  return "S" + digits.join("") + LETTERS[sum % 11];
}
