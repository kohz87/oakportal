"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui";
import { envelopeFileUrl } from "../_lib/envelope-file-url";
import { fieldPresetFor } from "../_lib/field-preset-for";
import { placeField } from "../_lib/place-field";
import { changeFieldKind } from "../_lib/change-field-kind";
import { fieldSummary } from "../_lib/field-summary";
import { replaceField } from "../_lib/replace-field";
import { signersForDocument } from "../_lib/signers-for-document";
import { tabDocumentNames } from "../_lib/tab-document-names";
import { signatureGaps } from "../_lib/signature-gaps";
import type { FieldRect } from "../_lib/field-rect";
import type { FieldKind, WizardField } from "../_lib/wizard-types";
import { FieldActionBar } from "./FieldActionBar";
import { FieldCanvas } from "./FieldCanvas";
import { FieldToolsCard } from "./FieldToolsCard";
import { FullScreenFields } from "./FullScreenFields";
import { FullScreenTools } from "./FullScreenTools";
import { PageThumbs } from "./PageThumbs";
import { useDeleteField } from "./use-delete-field";
import { useFieldKeys } from "./use-field-keys";
import { SelectedFieldCard } from "./SelectedFieldCard";
import { WizardNav } from "./WizardNav";
import type { WizardControls } from "./wizard-controls";

// Step 3: place signature and other fields on each document, for each signer. The page can also fill the screen
// (FullScreenFields); it shows the same canvas and the same wizard state, so there is one copy of the fields.
export function StepFields({ ctl }: { ctl: WizardControls }) {
  const { state } = ctl;
  const [full, setFull] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const deleteSelected = useDeleteField(ctl);
  useFieldKeys({
    rootRef,
    selected: state.selectedFieldKey !== null,
    fullScreen: full,
    onDelete: deleteSelected,
    onDeselect: () => ctl.update({ selectedFieldKey: null }),
  });
  const doc = state.documents[state.documentIndex] ?? state.documents[0];
  if (!doc || !state.envelopeId) return null;
  const documentId = doc.envelopeDocumentId;
  const docSigners = signersForDocument(state.signers, documentId);
  const active = docSigners.find((signer) => signer.id === state.activeSignerId) ?? docSigners[0] ?? null;
  const pageFields = state.fields.filter((field) => field.documentId === documentId && field.page === state.page);
  const selected = state.fields.find((field) => field.key === state.selectedFieldKey) ?? null;
  const gaps = signatureGaps(state.documents, state.signers, state.fields);
  const tool = fieldPresetFor(state.tool);
  const marked = [...new Set(state.fields.filter((field) => field.documentId === documentId).map((field) => field.page))];
  const busy = ctl.busy !== null;
  const names = state.documents.map((item) => item.name);
  const tabNames = tabDocumentNames(names);
  // Whole names, numbered when two are the same, so screen readers can tell those tabs apart too.
  const fullNames = tabDocumentNames(names, Infinity);

  const setFields = (fields: WizardField[], save: boolean) => ctl.setFields(fields, save);
  const placeAt = (rect: FieldRect) => {
    if (!active) return ctl.setError("Pick a signer first");
    const field = placeField({
      pointX: rect.x + rect.width / 2,
      pointY: rect.y + rect.height / 2,
      kind: state.tool,
      documentId,
      page: state.page,
      signerId: active.id,
    });
    ctl.update({ selectedFieldKey: field.key, activeSignerId: active.id });
    setFields([...state.fields, field], true);
  };
  const patchSelected = (change: Partial<WizardField>, save: boolean) => {
    if (!selected) return;
    setFields(replaceField(state.fields, selected.key, change), save);
  };
  const changeActive = (signerId: string) => {
    ctl.update({ activeSignerId: signerId });
    if (selected) patchSelected({ signerId }, true);
  };
  const goToPage = (page: number) => ctl.update({ page, selectedFieldKey: null });
  const actionBar = (inline: boolean) =>
    selected ? (
      <FieldActionBar
        inline={inline}
        summary={fieldSummary(selected.kind, docSigners, selected.signerId)}
        signerId={selected.signerId}
        signers={docSigners}
        onSigner={(signerId) => patchSelected({ signerId }, true)}
        onDelete={deleteSelected}
        onDone={() => ctl.update({ selectedFieldKey: null })}
        kind={selected.kind}
        required={selected.required}
        onRequired={(required) => patchSelected({ required }, true)}
      />
    ) : null;

  const canvas = (
    <FieldCanvas
      src={envelopeFileUrl(state.envelopeId, documentId)}
      pageNumber={state.page}
      fields={pageFields}
      signers={state.signers}
      selectedKey={state.selectedFieldKey}
      tool={tool}
      onPlace={placeAt}
      onSelect={(key) => ctl.update({ selectedFieldKey: key })}
      onRect={(key, rect) => setFields(replaceField(state.fields, key, { rect }), false)}
      onCommit={() => setFields(state.fields, true)}
      onDelete={deleteSelected}
    />
  );

  return (
    <div className="row esg-fields-step" ref={rootRef}>
      <section className="card grow esg-soft esg-fields-card">
        <div className="tools">
          <span className="acts">
            {state.documents.length > 1 ? (
              state.documents.map((item, index) => (
                <Button
                  key={item.envelopeDocumentId}
                  size="sm"
                  variant={index === state.documentIndex ? "primary" : "default"}
                  onClick={() => ctl.update({ documentIndex: index, page: 1, selectedFieldKey: null })}
                  title={fullNames[index]}
                  aria-label={fullNames[index]}
                  aria-pressed={index === state.documentIndex}
                >
                  {tabNames[index]}
                </Button>
              ))
            ) : (
              <b className="esg-doc-name">{doc.name}</b>
            )}
          </span>
          {state.documents.length > 1 ? <b className="esg-doc-name">{doc.name}</b> : null}
          <span className="acts">
            <Button size="sm" icon="spark" disabled={busy} onClick={() => void ctl.autoPlace()}>
              Auto-place signature blocks
            </Button>
            <Button size="sm" icon="maximise" onClick={() => setFull(true)}>
              Full screen
            </Button>
          </span>
        </div>
        <div className="vview">
          <PageThumbs pageCount={doc.pageCount} page={state.page} markedPages={marked} onPage={goToPage} />
          <div className="esg-page-col">
            {full ? null : canvas}
            <div className="vnav">
              <Button size="sm" disabled={state.page <= 1} onClick={() => goToPage(state.page - 1)}>
                Previous
              </Button>
              <span>
                Page <b>{state.page}</b> of {doc.pageCount}
              </span>
              <Button size="sm" disabled={state.page >= doc.pageCount} onClick={() => goToPage(state.page + 1)}>
                Next
              </Button>
            </div>
          </div>
        </div>
      </section>
      <aside className="side-col wiz-side">
        <FieldToolsCard
          tool={state.tool}
          onTool={(kind: FieldKind) => ctl.update({ tool: kind })}
          signers={docSigners}
          allSigners={state.signers}
          activeSignerId={active?.id ?? null}
          onActive={changeActive}
          gaps={gaps}
          problems={ctl.problems}
        />
        {selected ? (
          <SelectedFieldCard
            field={selected}
            signers={docSigners}
            onSigner={(signerId) => patchSelected({ signerId }, true)}
            onKind={(kind) => patchSelected(changeFieldKind(selected, kind), true)}
            onName={(label) => patchSelected({ label }, false)}
            onNameCommit={() => setFields(state.fields, true)}
            onRequired={(required) => patchSelected({ required }, true)}
            onDelete={deleteSelected}
            onDone={() => ctl.update({ selectedFieldKey: null })}
          />
        ) : null}
        <WizardNav
          onBack={() => ctl.goTo(2)}
          onNext={() => void ctl.nextFromFields()}
          nextLabel="Next: delivery and rules"
          nextDisabled={gaps.length > 0}
          busy={busy}
        />
      </aside>
      {selected && !full ? (
        <>
          <div className="fld-actbar-pad" aria-hidden="true" />
          {actionBar(false)}
        </>
      ) : null}
      {full ? (
        <FullScreenFields
          docName={doc.name}
          page={state.page}
          pageCount={doc.pageCount}
          onPage={goToPage}
          onDone={() => setFull(false)}
          tools={
            <FullScreenTools
              tool={state.tool}
              onTool={(kind: FieldKind) => ctl.update({ tool: kind })}
              signers={docSigners}
              activeSignerId={active?.id ?? null}
              onActive={changeActive}
              gaps={gaps}
            />
          }
          actions={actionBar(true)}
        >
          {canvas}
        </FullScreenFields>
      ) : null}
    </div>
  );
}
