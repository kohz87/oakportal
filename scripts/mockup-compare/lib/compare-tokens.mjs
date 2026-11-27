import { resolveScheme } from "./resolve-scheme.mjs";

// Compares the two sides' tokens (from parseTokenBlocks). Status: same, different, or missing (side says which side lacks it).
export function compareTokens(mock, app) {
  const names = [...new Set([...Object.keys(mock.base), ...Object.keys(app.base)])].sort();
  const norm = (v) => v.replace(/\s+/g, "").toLowerCase();
  const valueOf = (side, name, scheme) => {
    const raw = scheme === "dark" && name in side.dark ? side.dark[name] : side.base[name];
    return raw === undefined ? undefined : resolveScheme(raw, scheme);
  };
  return names.map((name) => {
    const row = {
      name,
      mockLight: valueOf(mock, name, "light"),
      mockDark: valueOf(mock, name, "dark"),
      appLight: valueOf(app, name, "light"),
      appDark: valueOf(app, name, "dark"),
    };
    if (row.mockLight === undefined) return { ...row, status: "missing", side: "mockup" };
    if (row.appLight === undefined) return { ...row, status: "missing", side: "app" };
    const same = norm(row.mockLight) === norm(row.appLight) && norm(row.mockDark ?? "") === norm(row.appDark ?? "");
    return { ...row, status: same ? "same" : "different" };
  });
}
