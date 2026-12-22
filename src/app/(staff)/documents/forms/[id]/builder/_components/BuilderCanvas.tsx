"use client";

import { useState, type DragEvent } from "react";
import { Button, Dialog, EmptyState } from "@/components/ui";
import { readInputType } from "@/lib/forms/input-type";
import { isAnswerable } from "@/server/forms/answerable-types";
import { AddFieldForm } from "./AddFieldForm";
import { BuilderFieldRow } from "./BuilderFieldRow";
import { BuilderFieldSearch } from "./BuilderFieldSearch";
import { FieldDragHandle } from "./FieldDragHandle";
import { FieldRowMenu } from "./FieldRowMenu";
import type { FormPresetOption } from "./preset-option";
import { reorderFormFieldsAction } from "../actions/reorder-form-fields-action";
import type { EditableField, RuleSourceField } from "../_lib/editable-field";
import { builderCellClass } from "../_lib/builder-cell-class";
import { groupFieldsBySection } from "../_lib/group-fields-by-section";
import { moveToIndex } from "../_lib/move-to-index";
import { plainTextLabel } from "../_lib/plain-text-label";
import { matchFieldSearch } from "../_lib/match-field-search";

export interface BuilderCanvasProps {
  formId: string;
  fields: EditableField[];
  presets: FormPresetOption[];
  canEdit: boolean;
  /** Responses or saved drafts exist: the answer key and the answer shape of a question are then fixed. */
  hasAnswers?: boolean;
}

// The question list with search, drag and keyboard reordering, and a row menu. The order changes at once and is put back if saving fails.
export function BuilderCanvas({ formId, fields, presets, canEdit, hasAnswers = false }: BuilderCanvasProps) {
  const [query, setQuery] = useState("");
  // The order the person has set, valid only until the server's list of questions changes (a question added, copied or moved
  // from the panel). From then on the server's order is used, and the person's order is dropped for good, so it cannot come
  // back if the list later returns to an earlier state.
  const serverIds = fields.map((field) => field.id);
  const serverKey = serverIds.join(",");
  const [local, setLocal] = useState<string[] | null>(null);
  const [seenKey, setSeenKey] = useState(serverKey);
  if (seenKey !== serverKey) {
    setSeenKey(serverKey);
    setLocal(null);
  }
  const order = local !== null && seenKey === serverKey ? local : serverIds;
  const setOrder = (ids: string[]) => setLocal(ids);
  const [dragId, setDragId] = useState<string | null>(null);
  const [drop, setDrop] = useState<{ id: string; edge: "before" | "after" } | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // The question to add a new one below; "end" adds it last.
  const [addAfter, setAddAfter] = useState<string | null>(null);
  const addOpen = addAfter !== null;

  // The order on screen: the saved order first, then any question the order does not list yet.
  const byId = new Map(fields.map((field) => [field.id, field]));
  const listed = order.filter((id) => byId.has(id));
  const unlisted = fields.map((field) => field.id).filter((id) => !listed.includes(id));
  const ordered = [...listed, ...unlisted].flatMap((id) => {
    const field = byId.get(id);
    return field ? [field] : [];
  });
  const searching = query.trim() !== "";
  const visible = searching ? ordered.filter((field) => matchFieldSearch(field, query)) : ordered;
  const position = new Map(ordered.map((field, index) => [field.id, index]));
  const movable = canEdit && !searching;

  const repeatMarker = (field: EditableField) => field.type === "PAGE_BREAK" && ["repeat_start", "repeat_end"].includes(readInputType(field.inputType) ?? "");

  // Saves a new order. Any other move waits until this one is saved; a refused save puts the old order back.
  const reorder = (from: number, to: number) => {
    if (saving || searching || from === to || from < 0 || from >= ordered.length || to < 0 || to >= ordered.length) return;
    const previous = ordered.map((field) => field.id);
    const next = moveToIndex(previous, from, to);
    setOrder(next);
    setError(null);
    setSaving(true);
    setAnnouncement("Moved to position " + (to + 1) + " of " + next.length);
    const putBack = (message: string) => {
      setOrder(previous);
      setError(message);
      setAnnouncement("The question did not move. The old order is back.");
    };
    reorderFormFieldsAction({ formId, fieldIds: next }).then(
      (result) => {
        setSaving(false);
        if (result && !result.ok) putBack(result.error);
      },
      () => {
        setSaving(false);
        putBack("The question could not be moved. Check your connection and try again.");
      },
    );
  };

  const closeAdd = () => setAddAfter(null);

  const resetDrag = () => {
    setDragId(null);
    setDrop(null);
  };
  const edgeOf = (event: DragEvent<HTMLElement>): "before" | "after" => {
    const rect = event.currentTarget.getBoundingClientRect();
    return event.clientY < rect.top + rect.height / 2 ? "before" : "after";
  };

  const renderRow = (field: EditableField) => {
    const index = position.get(field.id) ?? 0;
    const label = plainTextLabel(field.label);
    const edge = drop?.id === field.id ? drop.edge : null;
    const className = ["frm-row", builderCellClass(field), field.sectionTitle ? "frm-rep" : "", edge ? "frm-drop-" + edge : "", dragId === field.id ? "frm-dragging" : ""].filter(Boolean).join(" ");
    // A condition reads an answer, so page breaks and text blocks are not offered to it.
    const earlierFields: RuleSourceField[] = ordered.slice(0, index).filter((earlier) => isAnswerable(earlier.type)).map((earlier) => ({ key: earlier.key, label: earlier.label ?? earlier.key, choices: earlier.ruleChoices, multiple: earlier.type === "MULTIPLE_CHOICE" }));
    const dateFields = ordered.filter((other) => other.inputType === "date" && other.type === "SHORT_TEXT" && other.id !== field.id).map((other) => ({ key: other.key, label: other.label ?? other.key }));
    return (
      <div
        key={field.id}
        id={"field-" + field.id}
        className={className}
        draggable={movable}
        onDragStart={
          movable
            ? (event) => {
                // Only a drag of the row itself, not of text selected inside a box in the question panel.
                if (event.target !== event.currentTarget) return;
                event.dataTransfer?.setData("text/plain", field.id);
                setDragId(field.id);
              }
            : undefined
        }
        onDragOver={
          movable && dragId && dragId !== field.id
            ? (event) => {
                event.preventDefault();
                const next = edgeOf(event);
                if (drop?.id !== field.id || drop.edge !== next) setDrop({ id: field.id, edge: next });
              }
            : undefined
        }
        onDrop={
          movable && dragId
            ? (event) => {
                event.preventDefault();
                const from = position.get(dragId);
                const target = position.get(field.id);
                const edge = edgeOf(event);
                resetDrag();
                if (from === undefined || target === undefined) return;
                let to = edge === "before" ? target : target + 1;
                if (from < to) to -= 1;
                reorder(from, to);
              }
            : undefined
        }
        onDragEnd={movable ? resetDrag : undefined}
      >
        {canEdit ? (
          <FieldDragHandle label={label} index={index} total={ordered.length} disabled={!movable} onMove={(delta) => reorder(index, index + delta)} />
        ) : null}
        <BuilderFieldRow
          formId={formId}
          field={field}
          isFirst={index === 0}
          isLast={index === ordered.length - 1}
          earlierFields={earlierFields}
          allFields={ordered}
          hasAnswers={hasAnswers}
          presets={presets}
          dateFields={dateFields}
        />
        {canEdit ? (
          <FieldRowMenu
            formId={formId}
            fieldId={field.id}
            isFirst={index === 0 || searching}
            isLast={index === ordered.length - 1 || searching}
            isRepeatMarker={repeatMarker(field)}
            onAddBelow={() => setAddAfter(field.id)}
            onMove={(dir) => reorder(index, dir === "up" ? index - 1 : index + 1)}
          />
        ) : null}
      </div>
    );
  };

  if (fields.length === 0) {
    return <p className="foot-note">No questions yet. Use Add field below.</p>;
  }

  return (
    <>
      {fields.length > 5 ? <BuilderFieldSearch value={query} onChange={setQuery} count={visible.length} total={ordered.length} /> : null}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      {visible.length === 0 ? (
        <EmptyState title="No questions match." action={<Button onClick={() => setQuery("")}>Clear search</Button>} />
      ) : (
        // One flat list keyed by question: a question that moves between sections keeps its row (and the focus in it).
        <div className="frm-section">
          <div className="frm-canvas">
            {groupFieldsBySection(visible).flatMap((section) => [
              ...(section.title && section.fields[0] ? [<h3 key={"section-" + section.fields[0].id}>{section.title}</h3>] : []),
              ...section.fields.map(renderRow),
            ])}
          </div>
        </div>
      )}
      {canEdit ? (
        <Dialog open={addOpen} onClose={closeAdd} label="Add a question">
          <h2>Add a question</h2>
          <AddFieldForm key={addAfter} formId={formId} afterFieldId={addAfter ?? undefined} presets={presets} onClose={closeAdd} />
        </Dialog>
      ) : null}
    </>
  );
}
