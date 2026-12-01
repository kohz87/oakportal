import { failedPasswordRules, type PasswordRuleId } from "@/server/auth/password-rules";

// The mockup's three visible rules. Upper and lower case are one line; the 72-byte limit shows only when it is broken.
const LABELS: { label: string; ids: PasswordRuleId[]; onlyWhenFailing?: boolean }[] = [
  { label: "At least 12 characters", ids: ["length"] },
  { label: "A number", ids: ["number"] },
  { label: "An upper and a lower case letter", ids: ["upper", "lower"] },
  { label: "At most 72 bytes", ids: ["max"], onlyWhenFailing: true },
];

// Checked by the server when the form is sent: it cannot be shown as met while typing, so it says when it is checked.
const HISTORY_RULE = "Not one of your last 5 passwords (checked when you save)";

// Live checklist: a rule turns green once the typed password passes it, and red while the typed password breaks it.
export function PasswordRules({ password }: { password: string }) {
  const failing = new Set(failedPasswordRules(password).map((rule) => rule.id));
  return (
    <ul className="auth-rules" aria-label="Password rules">
      {LABELS.map(({ label, ids, onlyWhenFailing }) => {
        const broken = ids.some((id) => failing.has(id));
        if (onlyWhenFailing && !broken) return null;
        const met = password.length > 0 && !broken;
        const state = met ? "ok" : password.length > 0 && broken ? "bad" : undefined;
        return (
          <li key={label} className={state}>
            {label}
          </li>
        );
      })}
      <li className="later">{HISTORY_RULE}</li>
    </ul>
  );
}
