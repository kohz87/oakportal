"use client";

import { useState, type ReactNode } from "react";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { Field, Icon, SelectInput, TextInput } from "@/components/ui";
import { DOCUMENT_FONTS } from "@/lib/templates/letter/document-fonts";
import type { PageLetter } from "@/lib/templates/letter/page-letter";
import type { TemplateActionState } from "../../../_lib/template-action-state";
import { PAGE_SIZE_OPTIONS, TEMPLATE_CATEGORY_OPTIONS } from "../../../_lib/template-options";
import { useRememberedFold } from "../_lib/use-remembered-fold";

export interface TemplateDetailsCardProps {
  template: { name: string; description: string | null; category: string; pageSize: string };
  /** The answer to the last save: what was typed comes back with a refusal, and a refused field opens the card. */
  state: TemplateActionState;
  /** Just made and still empty: its name and category are yet to be chosen, so the card starts open. */
  isNew: boolean;
  /** Who is signed in: whether the card is open is remembered for each person. */
  userId: string | null;
  letter: PageLetter;
  onPageSize: (pageSize: string) => void;
  /** The fields that belong to the document: its font, size and margins. */
  children: ReactNode;
}

export const DETAIL_KEYS = ["name", "category", "pageSize", "description"];

// The details of a template, folded to one line while nobody changes them. Folded they stay in the form, so a save always sends them.
export function TemplateDetailsCard({ template, state, isNew, userId, letter, onPageSize, children }: TemplateDetailsCardProps) {
  const errors = state.fieldErrors ?? {};
  const [open, toggle] = useRememberedFold("oakportal.template-details." + (userId ?? ""), isNew ? "open" : "folded", DETAIL_KEYS.some((key) => errors[key]) ? state : null);
  const [now, setNow] = useState({ name: template.name, category: template.category, pageSize: template.pageSize });
  const labelOf = (options: readonly { value: string; label: string }[], value: string) => options.find((one) => one.value === value)?.label ?? value;
  const summary = [now.name.trim() || "No name", labelOf(TEMPLATE_CATEGORY_OPTIONS, now.category), labelOf(PAGE_SIZE_OPTIONS, now.pageSize), DOCUMENT_FONTS[letter.font].label + " " + letter.sizePt + " pt"].join(" · ");
  return (
    <section className="card">
      <div className="card-h tpl-fold">
        <div className="stack">
          <h2>
            <button type="button" className="tpl-fold-btn" aria-expanded={open} aria-controls="template-details" onClick={toggle}>
              Details
              <Icon name="down" size={18} />
            </button>
          </h2>
          <span className="s">{open ? "Shown in the template list and in generated documents" : summary}</span>
        </div>
      </div>
      <div className="tpl-form-grid" id="template-details" hidden={!open}>
        <Field label="Name">
          <TextInput name="name" defaultValue={state.values?.name ?? template.name} required maxLength={200} aria-invalid={errors.name ? true : undefined} onChange={(event) => setNow({ ...now, name: event.target.value })} />
          <FieldMessages name="name" messages={errors.name} />
        </Field>
        <Field label="Category">
          <SelectInput name="category" defaultValue={state.values?.category ?? template.category} options={TEMPLATE_CATEGORY_OPTIONS} onChange={(event) => setNow({ ...now, category: event.target.value })} />
          <FieldMessages name="category" messages={errors.category} />
        </Field>
        <Field label="Page size">
          <SelectInput
            name="pageSize"
            defaultValue={state.values?.pageSize ?? template.pageSize}
            options={PAGE_SIZE_OPTIONS}
            onChange={(event) => {
              setNow({ ...now, pageSize: event.target.value });
              onPageSize(event.target.value);
            }}
          />
          <FieldMessages name="pageSize" messages={errors.pageSize} />
        </Field>
        {children}
        <Field label="Description">
          <TextInput name="description" defaultValue={state.values?.description ?? template.description ?? ""} maxLength={1000} />
          <FieldMessages name="description" messages={errors.description} />
        </Field>
      </div>
    </section>
  );
}
