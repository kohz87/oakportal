"use client";

import { useContext, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { SelectInput } from "@/components/ui/SelectInput";
import { useToast } from "@/components/ui/useToast";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { OPTION_TYPES, type FieldSpec, type FieldType } from "@/lib/templates/fields/field-spec";
import { YEAR_QUESTION_TYPES } from "@/lib/templates/fields/document-year-end";
import { saveFieldTypesAction } from "../actions/save-field-types-action";
import { readOptionLines } from "../_lib/read-option-lines";
import { FieldTypeRow } from "./FieldTypeRow";
import { TemplateVersionContext } from "./template-version-context";

type Draft = { type: FieldType | null; options: string };

export interface FieldTypesCardProps {
  templateId: string;
  specs: FieldSpec[];
  canEdit: boolean;
  /** True when the page has no other primary button (a Word template has no Save in its head). */
  primary?: boolean;
  /** True when the template prints directors' fees, so it may name the question that says which year. */
  asksYear?: boolean;
}

// The template's field types, set here for both Word and app-made templates. Only a type set here is saved; a type the template already
// gives stays as it is when a field is left on Automatic. A field made in the text is changed there (Insert field) and is not listed.
export function FieldTypesCard({ templateId, specs, canEdit, primary = false, asksYear = false }: FieldTypesCardProps) {
  const toast = useToast();
  const token = useContext(TemplateVersionContext);
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(
      specs.map((spec) => [
        spec.key,
        {
          type: spec.source === "set" ? spec.type : null,
          options: spec.source === "set" && OPTION_TYPES.includes(spec.type) ? spec.choices.map((choice) => (spec.type === "choice" ? choice.label : choice.value)).join("\n") : "",
        },
      ]),
    ),
  );
  const [yearKey, setYearKey] = useState(() => specs.find((spec) => spec.documentYear)?.key ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (specs.length === 0) {
    return (
      <Card id="field-types" title="Field types">
        <p className="sub">The saved template asks for no values. One you add to the text shows here once it is saved.</p>
      </Card>
    );
  }

  // As the types stand on screen: the values a picked person supplies are not asked, so their rows say who fills them.
  const { questions } = splitCompanyQuestions(specs.map((spec) => ({ ...spec, type: drafts[spec.key]?.type ?? (spec.source === "set" ? "text" : spec.type) })));
  const suppliedBy = new Map(questions.flatMap((question) => (question.type === "person" ? question.details.map((detail) => [detail.key, question.label] as const) : [])));

  const yearQuestions = specs.filter((spec) => !suppliedBy.has(spec.key) && YEAR_QUESTION_TYPES.includes(drafts[spec.key]?.type ?? spec.type));
  const chosenYear = yearQuestions.some((spec) => spec.key === yearKey) ? yearKey : "";

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const fields = specs.map((spec) => {
      const draft = drafts[spec.key] ?? { type: null, options: "" };
      return {
        key: spec.key,
        valueType: spec.own ? null : draft.type,
        options: !spec.own && draft.type && OPTION_TYPES.includes(draft.type) ? readOptionLines(draft.options, draft.type === "choice" ? spec.choices : []) : [],
      };
    });
    const result = await token.save(
      (seenVersion) => saveFieldTypesAction({ templateId, seenVersion, fields, ...(asksYear ? { documentYearKey: chosenYear || null } : {}) }),
      (saved) => (saved.ok ? saved.version : undefined),
    );
    setSaving(false);
    if (!result.ok) return setError(result.error);
    toast.toast("Field types saved.");
  };

  return (
    <Card id="field-types" title="Field types" subtitle="Set the type of each value so it gets the right box and prints the right way.">
      <form onSubmit={(event) => void save(event)} className="field-types-form">
        {specs.filter((spec) => !spec.own).map((spec) => {
          const draft = drafts[spec.key] ?? { type: null, options: "" };
          return (
            <FieldTypeRow
              key={spec.key}
              spec={spec}
              type={draft.type}
              options={draft.options}
              disabled={!canEdit}
              suppliedBy={suppliedBy.get(spec.key)}
              onChange={(next) => setDrafts((current) => ({ ...current, [spec.key]: next }))}
            />
          );
        })}
        {asksYear && yearQuestions.length > 0 ? (
          <div className="field-type-row">
            <div>
              <p className="field-type-name">Financial year of the document</p>
              <p className="foot-note">Directors&apos; fees are taken for this year, so choose a question answered with a full date. Automatic uses a question named year end, and leaves a marked blank when it is not sure.</p>
            </div>
            <Field label="Question">
              <SelectInput
                disabled={!canEdit}
                value={chosenYear}
                options={[{ value: "", label: "Automatic" }, ...yearQuestions.map((spec) => ({ value: spec.key, label: spec.label }))]}
                onChange={(event) => setYearKey(event.target.value)}
              />
            </Field>
          </div>
        ) : null}
        {canEdit ? null : <p className="sub">Only people who can change templates can save field types.</p>}
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="field-types-actions">
          <Button type="submit" variant={primary ? "primary" : undefined} disabled={!canEdit || saving}>
            {saving ? "Saving…" : "Save field types"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
