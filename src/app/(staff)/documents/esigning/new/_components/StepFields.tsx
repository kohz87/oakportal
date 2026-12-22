"use client";

import { useReducer, useRef, useState, type CSSProperties } from "react";
import { Button, useToast } from "@/components/ui";
import { envelopeFileUrl } from "../_lib/envelope-file-url";
import { fieldEdits } from "../_lib/field-edits";
import { fieldPresetFor } from "../_lib/field-preset-for";
import { changeFieldKind } from "../_lib/change-field-kind";
import { fieldSummary } from "../_lib/field-summary";
import { replaceField } from "../_lib/replace-field";
import { tabDocumentNames } from "../_lib/tab-document-names";
import { signatureGaps } from "../_lib/signature-gaps";
import { documentsWithoutSignature } from "../_lib/documents-without-signature";
import { overlapNotes } from "../_lib/overlap-notes";
import { pageMarks } from "../_lib/page-marks";
import { ZOOM_FIT } from "../_lib/step-zoom";
import { zoomReducer } from "../_lib/zoom-reducer";
import type { FieldKind } from "../_lib/wizard-types";
import { DocumentTabs } from "./DocumentTabs";
import { FieldActionBar } from "./FieldActionBar";
import { FieldCanvas } from "./FieldCanvas";
import { FieldToolsCard } from "./FieldToolsCard";
import { FieldToolsNotes } from "./FieldToolsNotes";
import { FieldViewCard } from "./FieldViewCard";
import { FullScreenFields } from "./FullScreenFields";
import { FullScreenTools } from "./FullScreenTools";
import { PageThumbs } from "./PageThumbs";
import { PlacingNote } from "./PlacingNote";
import { UndoRedoButtons } from "./UndoRedoButtons";
import { useDeleteField } from "./use-delete-field";
import { useFieldKeys } from "./use-field-keys";
import { SignatureBlocksCard } from "./SignatureBlocksCard";
import { SelectedFieldCard } from "./SelectedFieldCard";
import type { WizardControls } from "./wizard-controls";

// Step 3: place signature and other fields on each document, for each signer. The page can also fill the screen
// (FullScreenFields); it shows the same canvas and the same wizard state, so there is one copy of the fields.
export function StepFields({ ctl }: { ctl: WizardControls }) {
  const { state } = ctl;
  const [full, setFull] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const deleteSelected = useDeleteField(ctl);
  const [zoom, dispatchZoom] = useReducer(zoomReducer, ZOOM_FIT);
  const { toast } = useToast();
  const doc = state.documents[state.documentIndex] ?? state.documents[0];
  const documentId = doc?.envelopeDocumentId ?? "";
  // Anyone may be given a first field on any document.
  const signers = state.signers;
  const active = signers.find((signer) => signer.id === state.activeSignerId) ?? signers[0] ?? null;
  const selected = state.fields.find((field) => field.key === state.selectedFieldKey) ?? null;
  const edits = fieldEdits(ctl, { documentId, page: state.page, pageCount: doc?.pageCount ?? 0, signerId: active?.id ?? null });
  const disarm = () => ctl.update({ tool: null });
  const deselect = () => ctl.update({ selectedFieldKey: null });
  // The line about the last auto-place would be wrong after an undo or redo, so both clear it.
  const undo = () => {
    setNotice(null);
    ctl.undo();
  };
  const redo = () => {
    setNotice(null);
    ctl.redo();
  };
  // Escape in full screen: disarm first, then let go of the field; false lets the full screen page close.
  const escape = () => {
    if (state.tool) disarm();
    else if (selected) deselect();
    else return false;
    return true;
  };
  useFieldKeys({
    rootRef,
    selected: selected !== null,
    armed: state.tool !== null,
    fullScreen: full,
    onDelete: deleteSelected,
    onDeselect: deselect,
    onDisarm: disarm,
    onUndo: undo,
    onRedo: redo,
    onDuplicate: edits.duplicate,
    onNudge: edits.nudge,
    onNudgeEnd: edits.endNudge,
  });
  if (!doc || !state.envelopeId) return null;
  const pageFields = state.fields.filter((field) => field.documentId === documentId && field.page === state.page);
  const gaps = signatureGaps(state.documents, state.signers, state.fields);
  const tool = state.tool ? fieldPresetFor(state.tool) : null;
  const busy = ctl.busy !== null;
  // While signature blocks are being placed the step takes no clicks or keys (see useStepFields).
  const autoPlacing = ctl.busy === "auto";
  const names = state.documents.map((item) => item.name);
  // Whole names; two that are the same carry a number apart from the name, and the tab cuts a long name with an ellipsis.
  const tabNames = tabDocumentNames(names);
  const src = envelopeFileUrl(state.envelopeId, documentId);
  const unsigned = documentsWithoutSignature(state.documents, signers, state.fields);
  const tabs = state.documents.map((item, index) => ({
    id: item.envelopeDocumentId,
    name: tabNames[index]!.name,
    suffix: tabNames[index]!.suffix,
    missing: unsigned.has(item.envelopeDocumentId),
  }));

  // Choosing a signer only decides who the next field is for. A placed field changes signer in its own controls.
  const changeActive = (signerId: string) => ctl.update({ activeSignerId: signerId });
  const chooseTool = (kind: FieldKind | null) => ctl.update({ tool: kind });
  const goToPage = (page: number) => ctl.update({ page, selectedFieldKey: null });
  const copyToAll = () => {
    const copies = edits.copyToAllPages();
    if (copies === null) return;
    toast(copies === 0 ? "Every other page already has this field" : copies === 1 ? "Copied to 1 page" : "Copied to " + copies + " pages");
  };
  const actionBar = (inline: boolean) =>
    selected ? (
      <FieldActionBar
        inline={inline}
        summary={fieldSummary(selected.kind, signers, selected.signerId)}
        signerId={selected.signerId}
        signers={signers}
        onSigner={(signerId) => edits.patchSelected({ signerId }, true)}
        onDelete={deleteSelected}
        onDuplicate={edits.duplicate}
        onDone={deselect}
        kind={selected.kind}
        required={selected.required}
        onRequired={(required) => edits.patchSelected({ required }, true)}
      />
    ) : null;
  const autoPlace = async () => {
    setNotice(null);
    setNotice(await ctl.autoPlace());
  };

  const canvas = (
    <FieldCanvas
      id="wizard-page"
      src={src}
      pageNumber={state.page}
      fields={pageFields}
      signers={state.signers}
      selectedKey={state.selectedFieldKey}
      tool={tool}
      onPlace={edits.placeAt}
      onPlaceCentre={edits.placeCentre}
      onSelect={(key) => ctl.update({ selectedFieldKey: key })}
      onRect={(key, rect) => ctl.setFields(replaceField(ctl.latestFields(), key, { rect }), false)}
      onCommit={() => ctl.setFields(ctl.latestFields(), true)}
      onDelete={deleteSelected}
    />
  );

  const status = autoPlacing ? "Placing the signature fields. With an AI connector this can take a minute." : notice;

  return (
    <>
      {/* Outside the step, which is inert (and so not read out) while auto-place runs; always mounted so it is announced. */}
      <p className="sr-only" role="status">
        {status}
      </p>
      <div className="row esg-fields-step" ref={rootRef} inert={autoPlacing}>
        <section className="card grow esg-soft esg-fields-card esg-doc-panel">
          <DocumentTabs
            tabs={tabs}
            current={state.documents.indexOf(doc)}
            panelId="esg-doc-panel"
            onSelect={(index) => ctl.update({ documentIndex: index, page: 1, selectedFieldKey: null })}
          />
          <div id="esg-doc-panel" role="tabpanel" aria-labelledby={"doc-tab-" + documentId} className="esg-doc-body">
            {/* Said to screen readers only: the armed field button and the signer chip show it on screen. */}
            <p className="sr-only" role="status">
              {tool && active && !full ? "Placing: " + tool.label + " for " + active.name : ""}
            </p>
            <div className="vview">
              <PageThumbs key={documentId} src={src} pageCount={doc.pageCount} page={state.page} marks={pageMarks(state.fields, signers, documentId)} onPage={goToPage} />
              <div className="esg-page-col">
                {full ? null : (
                  <div className="esg-zoom">
                    <div className="esg-zoom-page" style={{ "--zoom": zoom } as CSSProperties}>
                      {canvas}
                    </div>
                  </div>
                )}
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
          </div>
        </section>
        <aside className="side-col wiz-side">
          <FieldViewCard docName={doc.name} zoom={zoom} onZoom={dispatchZoom} onFullScreen={() => setFull(true)} showZoom={!full} />
          <FieldToolsCard
            tool={state.tool}
            onTool={chooseTool}
            signers={signers}
            activeSignerId={active?.id ?? null}
            onActive={changeActive}
            fields={state.fields}
            actions={<UndoRedoButtons canUndo={ctl.canUndo} canRedo={ctl.canRedo} onUndo={undo} onRedo={redo} stop={{ armed: state.tool !== null, onStop: disarm }} />}
            autoPlacing={autoPlacing}
            busy={busy}
            onAutoPlace={() => void autoPlace()}
            notice={status}
            aiOn={ctl.pickers.aiOn === true}
            aiNeedsDefault={ctl.pickers.aiNeedsDefault === true}
            canSetUpConnectors={ctl.pickers.canSetUpConnectors === true}
          />
          <SignatureBlocksCard blocks={ctl.blocks ?? []} documents={state.documents} signers={signers} onAssign={ctl.assignBlock} />
          <FieldToolsNotes overlaps={overlapNotes(state.documents, state.fields)} problems={ctl.problems} />
          {selected ? (
            <SelectedFieldCard
              field={selected}
              signers={signers}
              onSigner={(signerId) => edits.patchSelected({ signerId }, true)}
              onKind={(kind) => edits.patchSelected(changeFieldKind(selected, kind), true)}
              onName={(label) => edits.patchSelected({ label }, false)}
              onNameCommit={() => ctl.setFields(ctl.latestFields(), true)}
              onRequired={(required) => edits.patchSelected({ required }, true)}
              onDelete={deleteSelected}
              onDuplicate={edits.duplicate}
              onCopyToAll={doc.pageCount > 1 ? copyToAll : undefined}
              onDone={deselect}
            />
          ) : null}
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
            onEscape={escape}
            tools={
              <>
                <UndoRedoButtons canUndo={ctl.canUndo} canRedo={ctl.canRedo} onUndo={undo} onRedo={redo} />
                <PlacingNote tool={state.tool} signerName={active?.name ?? null} onStop={disarm} />
                <FullScreenTools
                  tool={state.tool}
                  onTool={chooseTool}
                  signers={signers}
                  activeSignerId={active?.id ?? null}
                  onActive={changeActive}
                  fields={state.fields}
                  gaps={gaps}
                />
              </>
            }
            actions={actionBar(true)}
          >
            {canvas}
          </FullScreenFields>
        ) : null}
      </div>
    </>
  );
}
