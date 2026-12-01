"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/ui";
import { formatDate } from "@/lib/time/format-date";
import type { ContactMergeSummary } from "@/server/contacts/get-contact-merge-summaries";
import { loadMergeComparisonAction } from "../actions/load-merge-comparison-action";
import { mergeContactsAction } from "../actions/merge-contacts-action";

export interface MergeCompareDialogProps {
  /** The two records, in the order shown (left, right). */
  contactIds: readonly [string, string];
  /** The record the system would keep, labelled "Suggested". It is not chosen for the person. */
  suggestedKeepId?: string;
  /** Why that record is suggested, shown above the table. */
  suggestionReason?: string;
  matchingReasons: readonly string[];
  /** The merge went through; keptContactId is the record that stays. */
  onMerged: (keptContactId: string) => void;
  onCancel: () => void;
}

const NONE = "None";

// Opened by the Merge buttons: the two records side by side, and a choice of which one to keep. Merge stays off until a record is chosen.
// The idempotency key is made when the dialog opens, so a double click merges once.
export function MergeCompareDialog({ contactIds, suggestedKeepId, suggestionReason, matchingReasons, onMerged, onCancel }: MergeCompareDialogProps) {
  const [records, setRecords] = useState<ContactMergeSummary[] | null>(null);
  const [keepId, setKeepId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const keyRef = useRef(Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12));
  const [leftId, rightId] = contactIds;

  useEffect(() => {
    let live = true;
    void loadMergeComparisonAction([leftId, rightId]).then((result) => {
      if (!live) return;
      if (result.ok) setRecords(result.contacts);
      else setError(result.error);
    });
    return () => {
      live = false;
    };
  }, [leftId, rightId]);

  const kept = records?.find((record) => record.contactId === keepId) ?? null;
  const dropped = records?.find((record) => record.contactId !== keepId) ?? null;

  function merge() {
    if (!kept || !dropped) return;
    setError(null);
    startTransition(async () => {
      const result = await mergeContactsAction({
        masterContactId: kept.contactId,
        sourceContactIds: [dropped.contactId],
        idempotencyKey: keyRef.current,
        matchingReasons: [...matchingReasons],
      });
      if (result.ok) onMerged(kept.contactId);
      else setError(result.error);
    });
  }

  const rows: [string, (record: ContactMergeSummary) => string][] = [
    ["Name", (record) => record.fullName],
    ["ID number", (record) => record.idNumberMasked ?? "No ID number"],
    ["Email", (record) => (record.emails.length > 0 ? record.emails.join(", ") : NONE)],
    ["Phone", (record) => (record.phones.length > 0 ? record.phones.join(", ") : NONE)],
    ["Companies", (record) => (record.companies.length > 0 ? record.companies.join(", ") : NONE)],
    ["Created", (record) => formatDate(record.createdAt)],
  ];

  return (
    <ConfirmDialog
      open
      title="Merge these two records?"
      confirmLabel={kept ? "Merge into " + kept.fullName : "Merge"}
      danger
      pending={pending}
      error={error}
      confirmDisabled={kept === null}
      onConfirm={merge}
      onCancel={onCancel}
    >
      {records === null ? (
        <p className="foot-note">{error ? "" : "Loading both records…"}</p>
      ) : (
        <>
          <p className="foot-note">
            Choose the record to keep. Company links and contact details of the other record move to it, and the other record is archived. The
            audit log keeps both. {suggestionReason ?? ""}
          </p>
          <table className="merge-compare">
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">Detail</span>
                </th>
                {records.map((record) => (
                  <th scope="col" key={record.contactId}>
                    <label>
                      <input
                        type="radio"
                        name="merge-keep"
                        value={record.contactId}
                        checked={keepId === record.contactId}
                        onChange={() => setKeepId(record.contactId)}
                      />{" "}
                      Keep this record{record.contactId === suggestedKeepId ? " (suggested)" : ""}
                    </label>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, read]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {records.map((record) => (
                    <td key={record.contactId}>{read(record)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {kept && dropped ? (
            <p>
              <b>{kept.fullName}</b> stays. <b>{dropped.fullName}</b> is archived.
            </p>
          ) : (
            <p className="foot-note">Choose which record to keep to turn on Merge.</p>
          )}
        </>
      )}
    </ConfirmDialog>
  );
}
