// How a link actually reaches a signer from this install. An email envelope whose mail only goes to the local outbox sends nothing,
// so the page words it like a link to hand over: it must not promise an email.
export function shownDeliveryMethod(deliveryMethod: string, transportKind: string | null): string {
  return deliveryMethod === "EMAIL" && transportKind === "outbox" ? "SHARE_LINK" : deliveryMethod;
}
