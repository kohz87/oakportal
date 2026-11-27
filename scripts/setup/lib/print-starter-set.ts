// Prints the lines the starter set reports, after the setup summary (which already showed any generated password).
export function printStarterSet(lines: readonly string[]): void {
  console.log(["  Singapore starter set added (nothing the firm changed was touched):", ...lines.map((line) => "    " + line)].join("\n"));
}
