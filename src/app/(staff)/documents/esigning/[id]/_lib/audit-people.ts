export interface PersonOption {
  key: string;
  label: string;
  count: number;
}

type Kind = "signer" | "copy" | "removed" | "address" | "team" | "system";
const SUFFIX: Record<Kind, string> = { signer: "signer", copy: "copy", removed: "removed", address: "address", team: "team", system: "automatic" };

// Who each audit row is about, as filter keys, and the people the filter offers with how many rows each covers. A signer or CC
// person is "r:<id>", an address not tied to anyone "to:<address>", a staff member "u:<user id>", and automatic mail (no actor, not
// something the signer did) also "system". Options: signers, copies, addresses, staff, System. The caller passes exactly the rows
// it shows, so the counts match them.
// A staff member is the same person as a recipient only on proof. Newer events the signer did while signed in to Oakportal carry
// that user's id (portalUserId): that is proof, unless the signer's email was corrected after it (the row may now be another person,
// and the id was only proof of the old address), or the same user's ids point at two different recipients. Older events, and
// everything else, rest on the email address: the account email
// equals the email of exactly one signer (or, when no signer has it, exactly one copy). Two matches prove nothing, and neither do
// equal names. Then the staff key is the recipient's key and a row carries it once. Two options that would read the same are told
// apart instead ("Ada (signer)", "Ada (team)"); a draft-only option does not make a visible one take a suffix.
export function auditPeople(input: {
  events: readonly { action: string; recipientId: string | null; actorUserId: string | null; to?: string; portalUserId?: string; change?: string | null; draft?: boolean }[];
  recipients: readonly { id: string; name: string; type: string; email?: string | null }[];
  staffNames: ReadonlyMap<string, string>;
  staffEmails: ReadonlyMap<string, string>;
}): { rowPeople: string[][]; options: PersonOption[] } {
  const SIGNER_ACTIONS = ["VIEWED", "CONSENTED", "SIGNED", "DECLINED", "ACCESS_CODE_SENT", "ACCESS_CODE_LOCKED"];
  const recipientOf = new Map(input.recipients.map((r) => [r.id, r]));
  // Staff user id -> the recipients their portal events name. An email correction drops what was named for that recipient so far.
  const claims = new Map<string, Set<string>>();
  for (const event of input.events) {
    if (!event.recipientId) continue;
    if (event.action === "CORRECTED" && event.change === "email") {
      for (const ids of claims.values()) ids.delete(event.recipientId);
    } else if (event.portalUserId && recipientOf.has(event.recipientId)) {
      claims.set(event.portalUserId, (claims.get(event.portalUserId) ?? new Set()).add(event.recipientId));
    }
  }
  // Staff user id -> the recipient they are proven to be.
  const linked = new Map<string, string>();
  for (const [userId, ids] of claims) if (ids.size === 1) linked.set(userId, [...ids][0]!);
  for (const event of input.events) {
    const userId = event.actorUserId;
    const email = userId ? input.staffEmails.get(userId)?.trim().toLowerCase() : undefined;
    if (!userId || !email || linked.has(userId)) continue;
    const same = input.recipients.filter((r) => (r.email ?? "").trim().toLowerCase() === email);
    const signers = same.filter((r) => r.type === "SIGNER");
    const copies = same.filter((r) => r.type === "CC");
    const match = signers.length > 0 ? (signers.length === 1 ? signers[0] : undefined) : copies.length === 1 ? copies[0] : undefined;
    if (match) linked.set(userId, match.id);
  }
  const labels = new Map<string, { label: string; rank: number; kind: Kind }>();
  // Keys on at least one row that is not a hidden-by-default draft edit.
  const onVisible = new Set<string>();
  const counts = new Map<string, number>();
  const rowPeople = input.events.map((event) => {
    const keys: string[] = [];
    const add = (key: string) => {
      if (!keys.includes(key)) keys.push(key);
    };
    const addRecipient = (id: string) => {
      const key = "r:" + id;
      add(key);
      const recipient = recipientOf.get(id);
      if (!labels.has(key)) {
        labels.set(key, !recipient
          ? { label: "Removed person", rank: 0, kind: "removed" }
          : recipient.type === "CC"
            ? { label: recipient.name, rank: 1, kind: "copy" }
            : { label: recipient.name, rank: 0, kind: "signer" });
      }
    };
    if (event.recipientId) {
      addRecipient(event.recipientId);
    } else if (event.to) {
      const key = "to:" + event.to.toLowerCase();
      add(key);
      if (!labels.has(key)) labels.set(key, { label: event.to, rank: 2, kind: "address" });
    }
    if (event.actorUserId) {
      const recipientId = linked.get(event.actorUserId);
      if (recipientId) {
        addRecipient(recipientId);
      } else {
        const key = "u:" + event.actorUserId;
        add(key);
        if (!labels.has(key)) labels.set(key, { label: input.staffNames.get(event.actorUserId) ?? "Former team member", rank: 3, kind: "team" });
      }
    }
    if (!event.actorUserId && !SIGNER_ACTIONS.includes(event.action)) {
      add("system");
      if (!labels.has("system")) labels.set("system", { label: "System", rank: 4, kind: "system" });
    }
    for (const key of keys) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
      if (!event.draft) onVisible.add(key);
    }
    return keys;
  });
  const entries = [...labels.entries()].sort(([, a], [, b]) => a.rank - b.rank);
  // Options that would read the same get what they are, then a number if that still is not enough. A copy already says "(copy)" and
  // a removed person "Removed person", so those only get the number.
  const plain = (kind: Kind, label: string) => (kind === "copy" ? label + " (copy)" : label);
  const groups = new Map<string, string[]>();
  for (const [key, { label, kind }] of entries) groups.set(plain(kind, label), [...(groups.get(plain(kind, label)) ?? []), key]);
  const used = new Set<string>();
  const options: PersonOption[] = entries.map(([key, { label, kind }]) => {
    const group = groups.get(plain(kind, label)) ?? [];
    const visibleInGroup = group.filter((other) => onVisible.has(other));
    const told = group.length > 1 && (kind === "signer" || kind === "team" || kind === "address" || kind === "system") && !(visibleInGroup.length === 1 && visibleInGroup[0] === key);
    const build = (n: number) => {
      const num = n > 1 ? " " + n : "";
      if (kind === "copy") return label + " (copy" + num + ")";
      if (kind === "removed") return label + num;
      return told ? label + " (" + SUFFIX[kind] + num + ")" : label + num;
    };
    let shown = build(1);
    for (let n = 2; used.has(shown); n++) shown = build(n);
    used.add(shown);
    return { key, label: shown, count: counts.get(key) ?? 0 };
  });
  return { rowPeople, options };
}
