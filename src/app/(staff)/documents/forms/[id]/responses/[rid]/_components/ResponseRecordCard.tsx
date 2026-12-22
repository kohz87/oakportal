"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { KeyValue, type KeyValuePair } from "@/components/ui/KeyValue";
import { useToast } from "@/components/ui/useToast";
import { linkResponseRecordAction } from "../actions/link-response-record-action";
import { LinkResponseDialog } from "./LinkResponseDialog";

// What the card shows for one link. label is null when the response is not linked (emptyText says what to show then);
// id is null when the person may not view the record; canChoose is false when they may not pick one.
export type LinkView = { id: string | null; label: string | null; canChoose: boolean; emptyText?: string };

export interface ResponseRecordCardProps {
  formId: string;
  submissionId: string;
  canUpdate: boolean;
  company: LinkView;
  contact: LinkView;
  companyOptions?: readonly { value: string; label: string }[];
  rows: readonly KeyValuePair[];
}

// The Record card of one response: the company and contact it is linked to (changed through a dialog), then the other rows.
export function ResponseRecordCard({ formId, submissionId, canUpdate, company, contact, companyOptions, rows }: ResponseRecordCardProps) {
  const [dialog, setDialog] = useState<"company" | "contact" | null>(null);
  const [removing, setRemoving] = useState(false);
  const { toast } = useToast();
  const linkRows: KeyValuePair[] = [
    ["Company", linkCell("company", company)],
    ["Contact", linkCell("contact", contact)],
  ];
  const current = dialog === "company" ? company : contact;
  return (
    <Card title="Record">
      <KeyValue pairs={[...linkRows, ...rows]} />
      {dialog ? (
        <LinkResponseDialog
          kind={dialog}
          formId={formId}
          submissionId={submissionId}
          current={current.id && current.label ? { id: current.id, name: current.label } : null}
          companyOptions={companyOptions}
          open
          onClose={() => setDialog(null)}
        />
      ) : null}
    </Card>
  );

  // Remove link goes away with the link, so focus moves to the button left in its row, else to the row itself.
  async function remove(kind: "company" | "contact", view: LinkView, cell: HTMLElement | null) {
    if (removing) return;
    setRemoving(true);
    const result = await linkResponseRecordAction(formId, submissionId, kind, null);
    setRemoving(false);
    toast(result.ok ? "Link removed" : result.error);
    if (result.ok) (view.canChoose ? cell?.querySelector("button") : cell)?.focus();
  }

  // The text of one link, with its buttons when the person may change links. The buttons wrap to a new line together.
  function linkCell(kind: "company" | "contact", view: LinkView) {
    const text = view.label ?? view.emptyText ?? "Not linked yet";
    if (!canUpdate) return text;
    // The row stays when its last button goes: it holds the focus then.
    return (
      <span data-link-cell="" tabIndex={-1}>
        {text}{" "}
        <span className="rsp-link-acts">
          {view.canChoose ? (
            <Button type="button" variant="ghost" size="sm" onClick={() => setDialog(kind)}>
              {view.label ? "Change" : "Link " + kind}
            </Button>
          ) : null}
          {view.label ? (
            <Button type="button" variant="ghost" size="sm" aria-disabled={removing || undefined} onClick={(event) => remove(kind, view, event.currentTarget.closest<HTMLElement>("[data-link-cell]"))}>
              Remove link
            </Button>
          ) : null}
        </span>
      </span>
    );
  }
}
