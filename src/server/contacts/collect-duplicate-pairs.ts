import { duplicatePairKey } from "./duplicate-pair-key";
import { forEachUnorderedPair } from "./for-each-unordered-pair";
import { groupContactsBy } from "./group-contacts-by";
import { hideDecidedCandidates, type StoredDuplicateDecision } from "./hide-decided-candidates";
import { nameMatchKey } from "@/lib/contacts/name-match-key";
import { nameMatchReason } from "./name-match-reason";
import { identityFingerprint } from "./identity-fingerprint";
import { sharesAValue } from "./shares-a-value";
import { valuesByContact } from "./values-by-contact";

export type DuplicateReason = "SAME_ID_NUMBER" | "SAME_NAME_AND_CONTACT" | "SIMILAR_NAME";

export interface DuplicateCandidateContact {
  id: string;
  fullName: string;
  contactType: string;
  canonicalName: string | null;
  idNumberHash: string | null;
}

export interface DuplicateCandidateDetail {
  contactId: string | null;
  detailType: string;
  value: string;
}

// The left contact is the one with the smaller id, the same order the decision was stored in.
export interface DuplicatePair {
  leftContactId: string;
  leftName: string;
  leftContactType: string;
  rightContactId: string;
  rightName: string;
  rightContactType: string;
  reasons: DuplicateReason[];
}

// Pairs the contacts with the same rules as findDuplicateContacts: same ID-number hash, or a matching name (ignoring
// case, spacing, punctuation, brackets and company endings) with a shared email or phone, or two companies whose names match that way. Pairs ruled out with NOT_DUPLICATE are left out while both records are unchanged.
// Pure: the caller loads the rows, this only works them out. Sorted by the left name, then the right name.
export function collectDuplicatePairs(
  contacts: readonly DuplicateCandidateContact[],
  details: readonly DuplicateCandidateDetail[],
  decisions: readonly StoredDuplicateDecision[],
): DuplicatePair[] {
  const values = valuesByContact(details);
  const pending = new Map<string, { left: DuplicateCandidateContact; right: DuplicateCandidateContact; reasons: Set<DuplicateReason> }>();
  const addPair = (first: DuplicateCandidateContact, second: DuplicateCandidateContact, reason: DuplicateReason) => {
    const [left, right] = first.id < second.id ? [first, second] : [second, first];
    const key = duplicatePairKey(left.id, right.id);
    const entry = pending.get(key) ?? { left, right, reasons: new Set<DuplicateReason>() };
    entry.reasons.add(reason);
    pending.set(key, entry);
  };

  for (const group of groupContactsBy(contacts, (contact) => contact.idNumberHash).values()) {
    forEachUnorderedPair(group, (first, second) => addPair(first, second, "SAME_ID_NUMBER"));
  }
  for (const group of groupContactsBy(contacts, (contact) => nameMatchKey(contact.fullName)).values()) {
    forEachUnorderedPair(group, (first, second) => {
      const reason = nameMatchReason(first, second, sharesAValue(values.get(first.id), values.get(second.id)));
      if (reason) addPair(first, second, reason);
    });
  }

  const fingerprints: Record<string, string> = {};
  for (const contact of contacts) {
    fingerprints[contact.id] = identityFingerprint(contact.canonicalName, contact.idNumberHash, values.get(contact.id) ?? []);
  }
  const decisionByKey = new Map<string, StoredDuplicateDecision>();
  for (const decision of decisions) {
    decisionByKey.set(duplicatePairKey(decision.leftContactId, decision.rightContactId), decision);
  }

  const pairs: DuplicatePair[] = [];
  for (const { left, right, reasons } of pending.values()) {
    const decision = decisionByKey.get(duplicatePairKey(left.id, right.id));
    if (decision && hideDecidedCandidates(left.id, [{ contactId: right.id }], [decision], fingerprints).length === 0) continue;
    pairs.push({
      leftContactId: left.id,
      leftName: left.fullName,
      leftContactType: left.contactType,
      rightContactId: right.id,
      rightName: right.fullName,
      rightContactType: right.contactType,
      reasons: [...reasons].sort(),
    });
  }
  return pairs.sort(
    (a, b) => a.leftName.localeCompare(b.leftName) || a.rightName.localeCompare(b.rightName) || a.leftContactId.localeCompare(b.leftContactId) || a.rightContactId.localeCompare(b.rightContactId),
  );
}
