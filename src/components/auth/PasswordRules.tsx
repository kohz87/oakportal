import { failedPasswordRules, type PasswordRuleId } from "@/server/auth/password-rules";

// Labels in display order. The rules themselves live in src/server/auth/password-rules.ts.
const LABELS: { id: PasswordRuleId; label: string }[] = [
  { id: "length", label: "At least 12 characters" },
  { id: "number", label: "Contains a number" },
  { id: "upper", label: "Contains an upper-case letter" },
  { id: "lower", label: "Contains a lower-case letter" },
  { id: "max", label: "At most 72 bytes" },
];

// Live checklist: a rule turns green once the typed password passes it.
export function PasswordRules({ password }: { password: string }) {
  const failing = new Set(failedPasswordRules(password).map((rule) => rule.id));
  return (
    <ul className="auth-rules" aria-label="Password rules">
      {LABELS.map(({ id, label }) => {
        const met = password.length > 0 && !failing.has(id);
        return (
          <li key={id} className={met ? "ok" : undefined}>
            {label}
          </li>
        );
      })}
    </ul>
  );
}
