"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ButtonLink, Card, Stepper } from "@/components/ui";
import type { DocumentTab } from "@/components/ui/document-tab-types";
import { DocumentTabs } from "@/components/ui/DocumentTabs";
import { draftWorkflowHref } from "@/lib/links/draft-workflow-href";
import { generatedDocumentHref } from "@/lib/links/generated-document-href";
import { titleWithoutCompany } from "@/server/generation/title-without-company";
import type { DraftWorkflow } from "@/server/generation/workflow/load-draft-workflow";
import { SaveBarNext, type EditorNow } from "../../generated/[id]/_lib/save-bar-next";
import type { DocumentState } from "../_lib/document-state";
import { companyStanding, type CompanyStanding } from "../_lib/company-standing";
import { envelopeHref } from "../_lib/envelope-href";
import { madeRow } from "../_lib/made-row";
import { useBatchEnvelopes } from "../_lib/use-batch-envelopes";
import { CompanySwitch } from "./CompanySwitch";
import { DraftNextSteps } from "./DraftNextSteps";
import { EnvelopeDialog } from "./EnvelopeDialog";
import { EnvelopeLine } from "./EnvelopeLine";

export interface DraftWorkflowDeskProps extends DraftWorkflow {
  documentId: string;
  /** This person may make envelopes. */
  canSend: boolean;
  /** The editor of the document on the screen; nothing once it is finalised. */
  children: ReactNode;
}

const PANEL = "fill-panel";
const MADE = { disabled: true, disabledReason: "The documents are made" };

// Step 3 for documents that are made: each in its own editor, with the documents made with it as tabs and Save in the place of Generate; from there they are finalised and go on to
// e-signing. Another tab saves this one first.
export function DraftWorkflowDesk({ documentId, documents, batchId, canSend, children }: DraftWorkflowDeskProps) {
  const router = useRouter();
  const editor = useRef<EditorNow | null>(null);
  const now = documents.find(({ id }) => id === documentId)!;
  const own = documents.filter(({ companyId }) => companyId === now.companyId);
  const envelopes = useBatchEnvelopes({ batchId, seals: {}, rows: documents.map(madeRow), remake: async (row) => ({ ...row, status: "FAILED", message: "Open it from the recycle bin, or generate it again." }) });
  const leave = async () => (await editor.current?.leave()) ?? true;
  const show = async (id: string) => {
    if (id !== documentId && (await leave())) router.push(draftWorkflowHref(id));
  };
  // Everything that is free goes along until the person takes a tick away. told: what the last press left out, which "Use it as it is now" goes by.
  const [asking, setAsking] = useState(false);
  const [unticked, setUnticked] = useState<string[]>([]);
  const told = useRef<string[]>([]);
  // An envelope that was begun for this document and isn't finished is gone on with: its documents, and no others.
  const leftOut = own.filter(({ id, envelopeId }) => id !== documentId && (now.isHalf ? envelopeId !== now.envelopeId : envelopeId !== null || unticked.includes(id))).map(({ id }) => id);
  const make = async (how: "again" | "anew" | "take", without: string[]) => {
    told.current = without;
    const row = (await envelopes.make([now.companyId], how, without))?.[now.companyId];
    setAsking(false);
    if (row?.status === "ready" && row.envelopeId && !row.message) router.push(envelopeHref(row.envelopeId));
    else router.refresh();
  };
  const isDraft = now.status === "DRAFT";
  const start = async () => {
    setUnticked([]);
    // Nothing is finalised then, and there is nothing to choose.
    if (!isDraft && own.length === 1) await make("again", []);
    else setAsking(true);
  };
  // A half-made envelope is gone on with by whoever began it (make); anybody else opens it, and so do they when a document of the batch is gone.
  const buttons = <DraftNextSteps documentId={documentId} isDraft={isDraft} leave={leave} canSend={canSend} isHalf={now.isHalf} openHref={now.envelopeId && (!now.isHalf || !batchId) ? envelopeHref(now.envelopeId) : null} envelope={batchId ? { busy: envelopes.busy, start } : null} />;
  const tell = useMemo(() => (next: EditorNow | null) => void (editor.current = next), []);
  // Of a Word draft nobody knows here what is left, so a company with one is never called complete.
  const standing = (all: typeof documents): CompanyStanding => {
    const known = all.flatMap(({ status, toDo }): DocumentState[] => (status === "FINALIZED" || toDo === 0 ? [{ kind: "done", word: "Complete", count: 0 }] : toDo === null ? [] : [{ kind: "todo", word: toDo + " to fill in", count: toDo }]));
    const is = companyStanding(known);
    return known.length < all.length && is.mark === "done" ? { said: null, mark: "none" } : is;
  };
  // The company stands above the tabs; two that would read the same keep their whole titles.
  const names = own.map(({ title, companyName }) => titleWithoutCompany(title, companyName));
  const tabs = own.map(({ id, title, status, toDo }, at): DocumentTab => ({ id, name: names.indexOf(names[at]!) === names.lastIndexOf(names[at]!) ? names[at]! : title, ...(status === "FINALIZED" ? { state: "done", note: "Finalised" } : toDo === null ? { state: "none", note: "Draft" } : toDo > 0 ? { state: "todo", note: toDo + " to fill in", count: toDo } : { state: "done", note: "Complete" }) }));
  const companies = [...new Map(documents.map(({ companyId, companyName }) => [companyId, companyName]))].map(([id, name]) => ({ id, name, ...standing(documents.filter(({ companyId }) => companyId === id)) }));
  const line = envelopes.rows[now.companyId];
  return (
    <>
      <div className="steps-line">
        <Stepper steps={[{ n: 1, label: "Documents", ...MADE }, { n: 2, label: "Companies", ...MADE }, { n: 3, label: "Fill in and edit" }]} current={3} />
      </div>
      <div className="fill-step">
        <CompanySwitch companies={companies} companyId={now.companyId} onCompany={(id) => void show(documents.find(({ companyId }) => companyId === id)!.id)} />
        {line && line.status !== "ready" ? <EnvelopeLine name={now.companyName} companyId={now.companyId} row={line} unmade={false} busy={envelopes.busy} onMake={(how = "again") => (how === "again" ? setAsking(true) : void make(how, told.current))} /> : null}
        <EnvelopeDialog open={asking} documents={own} documentId={documentId} leftOut={leftOut} busy={envelopes.busy} onLeftOut={setUnticked} onConfirm={() => void make("again", leftOut)} onCancel={() => setAsking(false)} />
        <div className="draft-desk">
          {tabs.length > 1 ? <DocumentTabs documents={tabs} current={documentId} panelId={PANEL} onSelect={(id) => void show(id)} /> : null}
          <div id={PANEL} {...(tabs.length > 1 ? { role: "tabpanel", "aria-labelledby": "doc-tab-" + documentId } : {})}>
            {isDraft ? (
              <SaveBarNext value={{ buttons, tell }}>{children}</SaveBarNext>
            ) : (
              <Card title="This document is finalised" subtitle="Its PDF is locked and in the vault. Unlock it on its own page to change it.">
                <div className="draft-done">
                  <ButtonLink href={generatedDocumentHref(documentId)}>Open the document</ButtonLink>
                  {buttons}
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
