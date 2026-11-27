// The Oakcloud import is on unless OAKCLOUD_IMPORT_ENABLED is exactly "false" (the off switch for after the switch-over).
// Read at call time, never cached.
export function oakcloudImportEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.OAKCLOUD_IMPORT_ENABLED !== "false";
}
