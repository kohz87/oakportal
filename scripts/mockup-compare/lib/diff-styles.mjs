import { STYLE_PROPS } from "./style-roles.mjs";

// Compares the two sides role by role. Returns one row per property that differs, and one row for a role present on one side only.
export function diffStyles(mock, app) {
  const rows = [];
  const roles = [...new Set([...Object.keys(mock), ...Object.keys(app)])];
  for (const role of roles) {
    const m = mock[role] ?? null;
    const a = app[role] ?? null;
    if (m === null && a === null) continue;
    if (m === null || a === null) {
      rows.push({ role, prop: "(element)", mock: m ? "present" : "absent", app: a ? "present" : "absent" });
      continue;
    }
    for (const prop of STYLE_PROPS) {
      if (m[prop] !== a[prop]) rows.push({ role, prop, mock: m[prop], app: a[prop] });
    }
  }
  return rows;
}
