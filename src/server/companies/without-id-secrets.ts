// Removes ID number ciphertext and hash from a row. Only last4 may leave the server.
export function withoutIdSecrets<T extends object>(row: T): Omit<T, "idNumberEncrypted" | "idNumberHash"> {
  const copy = Object.assign({}, row) as Record<string, unknown>;
  delete copy.idNumberEncrypted;
  delete copy.idNumberHash;
  return copy as Omit<T, "idNumberEncrypted" | "idNumberHash">;
}
