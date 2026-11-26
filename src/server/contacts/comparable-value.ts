// Email and phone values compared with a fixed form: lower-case email, digits-only phone.
export function comparableValue(detailType: string, value: string): string {
  return detailType === "EMAIL" ? value.trim().toLowerCase() : value.replace(/\D/g, "");
}
