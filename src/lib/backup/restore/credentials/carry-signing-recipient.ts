import { isoOf } from "./iso-of";
import { setColumn } from "./set-column";
import type { CarryRows } from "./credential-types";

// E-signing links. A signer that exists now keeps the live link hash (null when the link was removed with the signer or
// voided before they signed), the live access code, a removal or decline, and the higher session version (so old sessions
// stay ended). A live envelope keeps the link of a declined or expired signer, and of a signer who signed before a void, so
// where the backup would reopen an envelope that has since been voided, declined or expired, a signer who had not signed in
// the backup gets no link. A signer that does not exist now comes back with no link and no code; sending the envelope again
// makes a fresh link.
export const carrySigningRecipient: CarryRows = (rows, live, nowIso, _userId, all) => {
  const liveEnvelopes = all.live.get("EsigningEnvelope");
  const lapsed = (expiresAt: unknown) => {
    const iso = isoOf(expiresAt);
    return iso !== null && Date.parse(iso) <= Date.parse(nowIso);
  };
  // The envelopes the backup would bring back open to signing although they are closed now (or are gone).
  const reopened = new Set(
    (all.rows.EsigningEnvelope ?? [])
      .filter((envelope) => (envelope.status === "SENT" || envelope.status === "IN_PROGRESS") && !lapsed(envelope.expiresAt))
      .filter((envelope) => {
        const now = liveEnvelopes?.get(String(envelope.id));
        return !now || ["VOIDED", "DECLINED", "EXPIRED"].includes(String(now.status)) || lapsed(now.expiresAt);
      })
      .map((envelope) => String(envelope.id)),
  );
  let carried = 0;
  let voided = 0;
  for (const row of rows) {
    const now = live.get(String(row.id));
    if (!now) {
      let changed = setColumn(row, "accessTokenHash", null);
      changed = setColumn(row, "accessTokenEncrypted", null) || changed;
      changed = setColumn(row, "accessCodeHash", null) || changed;
      changed = setColumn(row, "accessCodeExpiresAt", null) || changed;
      if (changed) voided += 1;
      continue;
    }
    let changed = setColumn(row, "accessTokenHash", now.accessTokenHash);
    changed = setColumn(row, "accessCodeHash", now.accessCodeHash) || changed;
    changed = setColumn(row, "accessCodeExpiresAt", isoOf(now.accessCodeExpiresAt)) || changed;
    changed = setColumn(row, "accessCodeAttempts", now.accessCodeAttempts) || changed;
    const rowVersion = typeof row.sessionVersion === "number" ? row.sessionVersion : 1;
    changed = setColumn(row, "sessionVersion", Math.max(rowVersion, Number(now.sessionVersion ?? 1))) || changed;
    if (now.removedAt) {
      changed = setColumn(row, "removedAt", isoOf(now.removedAt)) || changed;
      changed = setColumn(row, "email", now.email) || changed;
    }
    if (now.declinedAt) {
      changed = setColumn(row, "declinedAt", isoOf(now.declinedAt)) || changed;
      changed = setColumn(row, "declineReason", now.declineReason) || changed;
      changed = setColumn(row, "status", now.status) || changed;
    }
    // A signed or declined signer cannot act on the envelope, so their link only shows where it stands.
    if (reopened.has(String(row.envelopeId)) && row.status !== "SIGNED" && row.status !== "DECLINED") {
      changed = setColumn(row, "accessTokenHash", null) || changed;
      changed = setColumn(row, "accessTokenEncrypted", null) || changed;
    }
    if (changed) carried += 1;
  }
  return { carried, voided };
};
