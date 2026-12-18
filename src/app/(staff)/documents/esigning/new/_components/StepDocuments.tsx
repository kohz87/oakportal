"use client";

import { Card, ProgressBar } from "@/components/ui";
import { addPickedFromPanel } from "./add-picked-from-panel";
import { CompanyChangeDialog } from "./CompanyChangeDialog";
import { CompanyPicker } from "./CompanyPicker";
import { DocumentSourcePanel } from "./DocumentSourcePanel";
import { EnvelopeDocsCard } from "./EnvelopeDocsCard";
import { EnvelopeTitleField } from "./EnvelopeTitleField";
import { PageDropOverlay } from "./PageDropOverlay";
import { SignatureRuleNote } from "./SignatureRuleNote";
import { UploadFailures } from "./UploadFailures";
import { usePageFileDrop } from "./use-page-file-drop";
import { WizardRow } from "./WizardRow";
import type { WizardControls } from "./wizard-controls";

// Step 1: what is in the envelope beside the company, then the documents to add (from the vault, generated documents, SharePoint or an upload) beside the title. Files can be dropped anywhere.
export function StepDocuments({ ctl }: { ctl: WizardControls }) {
  const { state, pickers } = ctl;
  const busy = ctl.busy !== null;
  const over = usePageFileDrop({ busy, onFiles: (files) => void ctl.uploadFiles(files) });
  const addedSourceIds = new Set(state.documents.flatMap((document) => (document.sourceId ? [document.sourceId] : [])));
  const progress = ctl.uploadProgress;
  return (
    <>
      <WizardRow
        wide={
          <>
            <EnvelopeDocsCard
              envelopeId={state.envelopeId}
              documents={state.documents}
              busy={busy}
              onMove={(from, to) => void ctl.moveDocument(from, to)}
              onRemove={(id) => void ctl.removeDocument(id)}
            />
            <SignatureRuleNote brief />
          </>
        }
        narrow={
          <Card title="Company">
            <CompanyPicker
              companies={pickers.companies}
              companyId={state.companyId}
              companyName={state.companyName}
              busy={busy}
              onPick={(company) => void ctl.changeCompany(company)}
            />
            {ctl.note ? (
              <p className="foot-note" role="status">
                {ctl.note}
              </p>
            ) : null}
          </Card>
        }
      />
      <WizardRow
        wide={
          <Card id="wizard-documents" title="Add documents" subtitle="Drop PDF files anywhere on this page">
            <UploadFailures lines={ctl.uploadFailures} />
            {progress ? (
              <div className="stack" role="status">
                <span className="foot-note">{"Adding " + (progress.done + 1) + " of " + progress.total + ": " + progress.name}</span>
                <ProgressBar value={Math.round((progress.done / progress.total) * 100)} label="Upload progress" />
              </div>
            ) : null}
            <DocumentSourcePanel
              addedSourceIds={addedSourceIds}
              busy={busy}
              onPick={(row, source) => void addPickedFromPanel(ctl, row, source)}
              onUpload={(files) => void ctl.uploadFiles(files)}
              envelopeId={state.envelopeId}
              companyId={state.companyId}
              onAddSharePoint={(items) => void ctl.addFromSharePoint(items)}
              canLinkFolder={pickers.canLinkFolder}
              sharePointOn={pickers.sharePointOn}
            />
          </Card>
        }
        narrow={
          <Card title="Envelope title" subtitle="Signers see this title">
            <EnvelopeTitleField
              title={state.title}
              saved={state.envelopeId !== null}
              onChange={(title) => ctl.update({ title })}
              onSave={(title) => void ctl.renameTitle(title)}
            />
          </Card>
        }
      />
      <PageDropOverlay over={over} busy={busy} />
      <CompanyChangeDialog
        open={Boolean(ctl.companyChoice)}
        companyName={ctl.companyChoice?.company?.name ?? null}
        documents={ctl.companyChoice?.documents ?? []}
        pending={busy}
        onKeep={() => void ctl.confirmCompany(false)}
        onRemove={() => void ctl.confirmCompany(true)}
        onCancel={ctl.cancelCompany}
      />
    </>
  );
}
