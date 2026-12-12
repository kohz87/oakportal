"use client";

import { addPickedFromPanel } from "./add-picked-from-panel";
import { CompanyPicker } from "./CompanyPicker";
import { DocumentSourcePanel } from "./DocumentSourcePanel";
import { EnvelopeDocsCard } from "./EnvelopeDocsCard";
import { SignatureRuleNote } from "./SignatureRuleNote";
import { UploadFailures } from "./UploadFailures";
import { EnvelopeTitleField } from "./EnvelopeTitleField";
import { WizardNav } from "./WizardNav";
import type { WizardControls } from "./wizard-controls";

// Step 1: choose the company, then the documents from the vault, generated documents or an upload.
export function StepDocuments({ ctl }: { ctl: WizardControls }) {
  const { state, pickers } = ctl;
  const addedSourceIds = new Set(state.documents.flatMap((document) => (document.sourceId ? [document.sourceId] : [])));
  const forCompany = (rows: typeof pickers.vault) =>
    state.companyId ? rows.filter((row) => row.companyId === state.companyId) : rows;
  return (
    <div className="row">
      <section className="card grow">
        {state.envelopeId ? (
          <EnvelopeTitleField
            key={state.envelopeId}
            title={state.title}
            onSave={(title) => void ctl.renameTitle(title)}
          />
        ) : null}
        <CompanyPicker
          companies={pickers.companies}
          companyId={state.companyId}
          companyName={state.companyName}
          busy={ctl.busy !== null}
          onPick={(company) => void ctl.changeCompany(company)}
        />
        <UploadFailures lines={ctl.uploadFailures} />
        <DocumentSourcePanel
          vaultRows={forCompany(pickers.vault)}
          generatedRows={forCompany(pickers.generated)}
          addedSourceIds={addedSourceIds}
          busy={ctl.busy !== null}
          onPick={(row, source) => void addPickedFromPanel(ctl, row, source)}
          onUpload={(files) => void ctl.uploadFiles(files)}
          envelopeId={state.envelopeId}
          companyId={state.companyId}
          onAddSharePoint={(items) => void ctl.addFromSharePoint(items)}
          sharePointOn={pickers.sharePointOn}
        />
      </section>
      <aside className="side-col wiz-side">
        <EnvelopeDocsCard
          documents={state.documents}
          busy={ctl.busy !== null}
          onRemove={(id) => void ctl.removeDocument(id)}
        />
        <SignatureRuleNote />
        <WizardNav onNext={() => ctl.goTo(2)} nextLabel="Next: signers" nextDisabled={state.documents.length === 0} busy={ctl.busy !== null} />
      </aside>
    </div>
  );
}
