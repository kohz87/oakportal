// What somebody must be allowed to do to hand the drafts of a batch to e-signing and send them. The vault, because finalising files a copy there.
export const SEND_RIGHTS = [
  ["esigning", "read"],
  ["esigning", "create"],
  ["esigning", "update"],
  ["generation", "create"],
  ["generation", "update"],
  ["companies", "read"],
  ["vault", "create"],
] as const;
