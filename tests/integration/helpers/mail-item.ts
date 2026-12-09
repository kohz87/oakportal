// A delta item as Graph sends the selected fields (made-up values).
export function mailItem(id: string, o: { from: string; to?: string[]; cc?: string[]; subject?: string; sentAt?: string }) {
  const who = (address: string) => ({ emailAddress: { address } });
  return {
    id: "graph-" + id,
    internetMessageId: "<" + id + "@mail.example>",
    subject: o.subject ?? "Subject " + id,
    from: who(o.from),
    toRecipients: (o.to ?? []).map(who),
    ccRecipients: (o.cc ?? []).map(who),
    receivedDateTime: "2026-12-05T01:00:00Z",
    sentDateTime: o.sentAt ?? "2026-12-05T00:59:00Z",
    webLink: "https://outlook.office.com/mail/item/" + id,
    conversationId: "conv-" + id,
  };
}

