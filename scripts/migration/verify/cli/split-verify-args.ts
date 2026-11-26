// Verify takes the migrator's arguments plus the opt-in --show-masked flag. Returns the flag and the other arguments.
export function splitVerifyArgs(argv: string[]): { showMasked: boolean; rest: string[] } {
  const rest = argv.filter((arg) => arg !== "--show-masked");
  return { showMasked: rest.length !== argv.length, rest };
}
