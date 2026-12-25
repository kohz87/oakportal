// What somebody must be allowed to do to make a batch and its envelopes in e-signing: the one list the offer (maySendForSigning) and every server function of it (requireSendRights) go
// by. The vault, because finalising files a copy there.
export const SEND_RIGHTS = [
  ["esigning", "read"],
  ["esigning", "create"],
  ["esigning", "update"],
  ["generation", "read"],
  ["generation", "create"],
  ["generation", "update"],
  ["templates", "read"],
  ["companies", "read"],
  ["vault", "create"],
] as const;
