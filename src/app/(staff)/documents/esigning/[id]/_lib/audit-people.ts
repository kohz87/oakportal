export interface PersonOption {
  key: string;
  label: string;
  count: number;
}

// Who each audit row is about, as filter keys, and the people the filter offers with how many rows each covers. A signer or CC
// person is "r:<id>", an address not tied to anyone "to:<address>", a staff member "u:<user id>", and automatic mail (no actor, not
// something the signer did) also "system". Options: signers, copies, addresses, staff, System. The caller passes exactly the rows
// it shows, so the counts match them.
export function auditPeople(input: {
  events: readonly { action: string; recipientId: string | null; actorUserId: string | null; to?: string }[];
  recipients: readonly { id: string; name: string; type: string }[];
  staffNames: ReadonlyMap<string, string>;
}): { rowPeople: string[][]; options: PersonOption[] } {
  const SIGNER_ACTIONS = ["VIEWED", "CONSENTED", "SIGNED", "DECLINED", "ACCESS_CODE_SENT", "ACCESS_CODE_LOCKED"];
  const labels = new Map<string, { label: string; rank: number }>();
  const counts = new Map<string, number>();
  const rowPeople = input.events.map((event) => {
    const keys: string[] = [];
    if (event.recipientId) {
      const key = "r:" + event.recipientId;
      keys.push(key);
      const recipient = input.recipients.find((r) => r.id === event.recipientId);
      if (!labels.has(key)) {
        labels.set(key, recipient
          ? { label: recipient.type === "CC" ? recipient.name + " (copy)" : recipient.name, rank: recipient.type === "CC" ? 1 : 0 }
          : { label: "Removed person", rank: 0 });
      }
    } else if (event.to) {
      const key = "to:" + event.to.toLowerCase();
      keys.push(key);
      if (!labels.has(key)) labels.set(key, { label: event.to, rank: 2 });
    }
    if (event.actorUserId) {
      const key = "u:" + event.actorUserId;
      keys.push(key);
      if (!labels.has(key)) labels.set(key, { label: input.staffNames.get(event.actorUserId) ?? "Former team member", rank: 3 });
    }
    if (!event.actorUserId && !SIGNER_ACTIONS.includes(event.action)) {
      keys.push("system");
      if (!labels.has("system")) labels.set("system", { label: "System", rank: 4 });
    }
    for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
    return keys;
  });
  const options: PersonOption[] = [...labels.entries()]
    .sort(([, a], [, b]) => a.rank - b.rank)
    .map(([key, { label }]) => ({ key, label, count: counts.get(key) ?? 0 }));
  return { rowPeople, options };
}
