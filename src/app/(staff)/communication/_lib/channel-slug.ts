// A channel as it is written in the page address: "EMAIL_CHANNEL" is "email", "PORTAL_MESSAGE_CHANNEL" is "portal-message",
// "CALL" is "call". The address never shows the code.
export function channelSlug(channel: string): string {
  return channel.replace(/_CHANNEL$/, "").toLowerCase().replace(/_/g, "-");
}
