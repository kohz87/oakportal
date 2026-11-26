// Password rules shared by the forms and the services. Length counts characters; the byte rule
// exists because bcrypt only reads the first 72 bytes.
export type PasswordRuleId = "length" | "number" | "upper" | "lower" | "max";

export type PasswordRule = { id: PasswordRuleId; message: string; test: (password: string) => boolean };

export const PASSWORD_MIN_LENGTH = 12;

const RULES: PasswordRule[] = [
  { id: "length", message: "At least 12 characters", test: (pw) => Array.from(pw).length >= PASSWORD_MIN_LENGTH },
  { id: "number", message: "Contains a number", test: (pw) => /\d/.test(pw) },
  { id: "upper", message: "Contains an upper-case letter", test: (pw) => /[A-Z]/.test(pw) },
  { id: "lower", message: "Contains a lower-case letter", test: (pw) => /[a-z]/.test(pw) },
  { id: "max", message: "At most 72 bytes", test: (pw) => Buffer.byteLength(pw, "utf8") <= 72 },
];

// Returns the rules the password breaks, in display order. An empty list means the password is acceptable.
export function failedPasswordRules(password: string): { id: PasswordRuleId; message: string }[] {
  return RULES.filter((rule) => !rule.test(password)).map(({ id, message }) => ({ id, message }));
}
