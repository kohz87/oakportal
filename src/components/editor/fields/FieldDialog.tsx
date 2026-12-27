"use client";

import { useState, type FormEvent } from "react";
import { FieldInput } from "@/app/(staff)/documents/generate/_components/FieldInput";
import { readOptionLines } from "@/app/(staff)/setup/templates/[id]/_lib/read-option-lines";
import { Button, Dialog, Field, SegmentedControl, SelectInput, TextArea, TextInput, TogglePill } from "@/components/ui";
import { ASKED_DATE_LOOKS } from "@/lib/templates/field-look/asked-date-looks";
import type { FieldType } from "@/lib/templates/fields/field-spec";
import { FIELD_TYPE_LABELS } from "@/lib/templates/fields/field-type-labels";
import { parseFieldChoices } from "@/lib/templates/fields/parse-field-choices";
import type { FieldDefinition } from "@/lib/templates/own-fields/field-definition-schema";
import type { TemplateField } from "@/lib/templates/own-fields/template-fields";
import { REPEAT_LABELS } from "@/lib/templates/repeats/repeat-labels";
import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";
import { dateLookExample } from "./date-look-example";
import { readFieldForm, type FieldForm } from "./field-form";
import { PersonGroupsField } from "./PersonGroupsField";
import type { DateLook } from "./write-field";

export interface FieldDialogProps {
  /** The field to change, or null for a new one. */
  field: TemplateField | null;
  /** What a new one starts with: a name that was searched for, or the selected words as its usual answer, a date in the look it has there. */
  start?: Partial<Pick<FieldForm, "label" | "type" | "usual">> & { look?: number };
  /** The selected words become the field. */
  isWords?: boolean;
  /** Every field of the text. */
  others: readonly TemplateField[];
  /** The keys a new field can't have. */
  taken: ReadonlySet<string>;
  /** The list of people of the section the cursor is in. */
  repeat: SectionRepeat | null;
  /** Where it is used, in words. */
  used?: string;
  /** look: how a date prints where it goes in. */
  onSave: (field: FieldDefinition, look: DateLook | null) => void;
  /** Absent for a field only the library's sections have. */
  onRemove?: () => void;
  onClose: () => void;
}

const KINDS: readonly { value: FieldType; label: string }[] = [
  { value: "text", label: "Short text" },
  { value: "textarea", label: "Long text" },
  { value: "number", label: "Number" },
  { value: "currency", label: "Amount in S$" },
  { value: "date", label: "Date" },
  { value: "boolean", label: "Yes or no" },
  { value: "choice", label: "Choice from a list" },
  { value: "person", label: "Name of a person" },
];
// What can be asked about each person of a list.
const EACH_KINDS: readonly FieldType[] = ["text", "number", "currency", "date"];

// Makes a field, or changes one: its name, what is asked, and under More what stands under its box and its usual answer. Nothing changes until it is saved, which is one step for Undo.
export function FieldDialog({ field, start = {}, isWords = false, others, taken, repeat, used, onSave, onRemove, onClose }: FieldDialogProps) {
  const [form, setForm] = useState<FieldForm>(() => {
    const options = parseFieldChoices(field?.options);
    const values = options.map(({ value }) => value);
    const type = field?.type ?? start.type ?? "text";
    return { label: field?.label ?? start.label ?? "", type, choices: type === "choice" ? options : [], groups: type === "person" ? values : [], service: type === "fee" ? values : [], needed: !field?.optional, help: field?.help ?? "", usual: field?.usual ?? start.usual ?? "", perPerson: false };
  });
  const [lines, setLines] = useState(() => form.choices.map((one) => (typeof one === "string" ? one : one.label)).join("\n"));
  const [look, setLook] = useState(start.look ?? 0);
  const [more, setMore] = useState(form.help !== "" || form.usual !== "");
  const [asked, setAsked] = useState(false);
  const set = (changes: Partial<FieldForm>) => setForm({ ...form, ...changes });
  const read = readFieldForm(form, { field, others, taken });
  const problems = asked && "problems" in read ? read.problems : {};
  const isEach = field ? field.key.startsWith("item.") : form.perPerson;
  const mayEach = field === null && repeat !== null && repeat !== "resolutions";
  const kinds = [...KINDS, ...(KINDS.some(({ value }) => value === form.type) ? [] : [{ value: form.type, label: FIELD_TYPE_LABELS[form.type] }])].filter(({ value }) => !isEach || EACH_KINDS.includes(value));
  const hasUsual = !isEach && form.type !== "person" && form.type !== "fee";
  const submit = (event: FormEvent) => {
    event.preventDefault();
    // Its form lies in the page's own in the tree of React, which must not hear of it.
    event.stopPropagation();
    setAsked(true);
    if ("field" in read) return onSave(read.field, read.field.type === "date" ? ASKED_DATE_LOOKS[look]! : null);
    if (read.problems.usual) setMore(true);
  };
  const title = field ? "Change field" : isWords ? "Make this a field" : "New field";
  return (
    <Dialog open onClose={onClose} label={title}>
      <h2>{title}</h2>
      <form onSubmit={submit} className="stack form-gap tpl-field-form" noValidate>
        {field ? null : <p className="foot-note">{isWords ? "The selected words become a field, and are its usual answer. It is asked beside each new document." : "Asked beside each new document, and printed where you put it. Until it is answered it stands out in orange."}</p>}
        <Field label="Name">
          <TextInput value={form.label} maxLength={100} placeholder="Loan amount" aria-invalid={problems.label ? true : undefined} onChange={(event) => set({ label: event.target.value })} />
          {problems.label ? <span className="form-error" role="alert">{problems.label}</span> : null}
        </Field>
        <Field label="What is asked">
          <SelectInput value={form.type} options={kinds} onChange={(event) => set({ type: event.target.value as FieldType, usual: "" })} />
        </Field>
        {form.type === "choice" ? (
          <Field label="What can be chosen">
            <TextArea
              rows={4}
              value={lines}
              placeholder="One on each line"
              aria-invalid={problems.choices ? true : undefined}
              onChange={(event) => {
                setLines(event.target.value);
                set({ choices: readOptionLines(event.target.value, parseFieldChoices(field?.options)) });
              }}
            />
            {problems.choices ? <span className="form-error" role="alert">{problems.choices}</span> : null}
          </Field>
        ) : null}
        {form.type === "person" ? <PersonGroupsField chosen={form.groups} onChange={(groups) => set({ groups })} /> : null}
        {form.type === "date" && field === null ? (
          <Field label="Prints as">
            <SelectInput value={String(look)} options={ASKED_DATE_LOOKS.map((one, i) => ({ value: String(i), label: dateLookExample(one) }))} onChange={(event) => setLook(Number(event.target.value))} />
          </Field>
        ) : null}
        {mayEach ? (
          <div className="field">
            <span>Asked</span>
            <SegmentedControl label="Asked" compact items={[{ value: "once", label: "Once" }, { value: "each", label: "For " + REPEAT_LABELS[repeat].split(" ").slice(0, 2).join(" ") }]} value={form.perPerson ? "each" : "once"} onChange={(value) => set({ perPerson: value === "each", ...(value === "each" && !EACH_KINDS.includes(form.type) ? { type: "text", usual: "" } : {}) })} />
          </div>
        ) : null}
        <TogglePill label="Has to be filled in" description={form.needed ? undefined : "It may stay blank. Then nothing prints there."} checked={form.needed} onChange={(needed) => set({ needed })} />
        {isEach ? null : (
          <button type="button" className="secs-link" aria-expanded={more} onClick={() => setMore(!more)}>
            {more ? "Less" : "More"}
          </button>
        )}
        {more && !isEach ? (
          <>
            <Field label="Help line">
              <TextInput value={form.help} maxLength={300} placeholder="Shown under its box" onChange={(event) => set({ help: event.target.value })} />
            </Field>
            {hasUsual ? <FieldInput spec={{ key: "usual", label: "Usual answer", type: form.type, choices: parseFieldChoices(form.choices), source: "set" }} name="usual" value={form.usual} problem={problems.usual} hint="Filled in from the start. It can be changed in each document." onChange={(usual) => set({ usual })} /> : null}
          </>
        ) : null}
        {used ? <p className="foot-note">{used}</p> : null}
        <div className="acts end">
          {onRemove ? <Button variant="danger" className="acts-start" onClick={onRemove}>Remove</Button> : null}
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary">{field ? "Save" : "Put it in"}</Button>
        </div>
      </form>
    </Dialog>
  );
}
