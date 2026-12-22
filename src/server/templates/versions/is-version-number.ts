// True for a number the version column can hold. One typed into an address may not be; the database would answer it with a server error.
export function isVersionNumber(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= 2_147_483_647;
}
