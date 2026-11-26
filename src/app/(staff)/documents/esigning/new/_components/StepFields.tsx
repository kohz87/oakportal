"use client";

import { Button } from "@/components/ui";
import { envelopeFileUrl } from "../_lib/envelope-file-url";
import { fieldPresetFor } from "../_lib/field-preset-for";
import { placeField } from "../_lib/place-field";
import { clampRect } from "../_lib/clamp-rect";
import { removeField } from "../_lib/remove-field";
import { replaceField } from "../_lib/replace-field";
import { signersForDocument } from "../_lib/signers-for-document";
import { signatureGaps } from "../_lib/signature-gaps";
import type { FieldRect } from "../_lib/field-rect";
import type { FieldKind, WizardField } from "../_lib/wizard-types";
import { FieldCanvas } from "./FieldCanvas";
import { FieldToolsCard } from "./FieldToolsCard";
import { PageThumbs } from "./PageThumbs";
import { SelectedFieldCard } from "./SelectedFieldCard";
import { WizardNav } from "./WizardNav";
import type { WizardControls } from "./wizard-controls";

// Step 3: place signature and other fields on each document, for each signer.
export function StepFields({ ctl }: { ctl: WizardControls }) {
  const { state } = ctl;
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

  return (
    <div className="row">
      <section className="card grow esg-soft">
        <div className="tools">
          <span className="acts">
            {state.documents.length > 1 ? (
              state.documents.map((item, index) => (
                <Button
                  key={item.envelopeDocumentId}
                  size="sm"
                  variant={index === state.documentIndex ? "primary" : "default"}
                  onClick={() => ctl.update({ documentIndex: index, page: 1, selectedFieldKey: null })}
                >
                  {item.name.slice(0, 22)}
                </Button>
              ))
            ) : (
              <b className="esg-doc-name">{doc.name}</b>
            )}
          </span>
          <span className="acts">
            <Button size="sm" icon="spark" disabled={busy} onClick={() => void ctl.autoPlace()}>
              Auto-place signature blocks
            </Button>
          </span>
        </div>
        <div className="vview">
          <PageThumbs
            pageCount={doc.pageCount}
            page={state.page}
            markedPages={marked}
            onPage={(page) => ctl.update({ page, selectedFieldKey: null })}
          />
          <div className="esg-page-col">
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
            />
            <div className="vnav">
              <Button size="sm" disabled={state.page <= 1} onClick={() => ctl.update({ page: state.page - 1, selectedFieldKey: null })}>
                Previous
              </Button>
              <span>
                Page <b>{state.page}</b> of {doc.pageCount}
              </span>
              <Button
                size="sm"
                disabled={state.page >= doc.pageCount}
                onClick={() => ctl.update({ page: state.page + 1, selectedFieldKey: null })}
              >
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
          onActive={(signerId) => {
            ctl.update({ activeSignerId: signerId });
            if (selected) patchSelected({ signerId }, true);
          }}
          gaps={gaps}
          problems={ctl.problems}
        />
        {selected ? (
          <SelectedFieldCard
            field={selected}
            signers={docSigners}
            onSigner={(signerId) => patchSelected({ signerId }, true)}
            onKind={(kind) => {
              const preset = fieldPresetFor(kind);
              const rect = clampRect({ ...selected.rect, width: preset.width, height: preset.height }, preset.width, preset.height);
              patchSelected({ kind, rect }, true);
            }}
            onDelete={() => {
              setFields(removeField(state.fields, selected.key), true);
              ctl.update({ selectedFieldKey: null });
            }}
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
    </div>
  );
}
