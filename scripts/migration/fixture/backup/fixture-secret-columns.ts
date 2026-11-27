// Columns Oakcloud locks with its ENCRYPTION_KEY (src/services/backup/full/secret-columns.ts).
const SECRET_COLUMNS: Record<string, string[]> = {
  connectors: ["credentials"],
  backup_settings: ["password_ciphertext"],
};

export function fixtureSecretColumnsFor(table: string): string[] {
  return Object.prototype.hasOwnProperty.call(SECRET_COLUMNS, table) ? SECRET_COLUMNS[table] : [];
}
