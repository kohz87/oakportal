import { fieldValueProblem } from "@/lib/templates/fields/field-value-problem";
import type { FieldChoice, FieldType } from "@/lib/templates/fields/field-spec";
import { definitionSpec } from "@/lib/templates/own-fields/definition-spec";
import type { FieldDefinition } from "@/lib/templates/own-fields/field-definition-schema";
import { newFieldKey } from "@/lib/templates/own-fields/new-field-key";
import type { TemplateField } from "@/lib/templates/own-fields/template-fields";

// What the box for a field holds while somebody fills it in. choices, groups: what can be chosen, for a choice and for a person. perPerson: asked about each person of the section.
export type FieldForm = { label: string; type: FieldType; choices: (string | FieldChoice)[]; groups: string[]; service: (string | FieldChoice)[]; needed: boolean; help: string; usual: string; perPerson: boolean };

// The field the form describes, or what is wrong with it, by box. field: the one that is changed, whose key stays: answers, rules and other places know it by that. others: every other field of the text; no two have
// one name. taken: the keys a new field can't have.
export function readFieldForm(form: FieldForm, { field, others, taken }: { field: Pick<TemplateField, "key"> | null; others: readonly Pick<TemplateField, "key" | "label">[]; taken: ReadonlySet<string> }): { field: FieldDefinition } | { problems: Partial<Record<"label" | "choices" | "usual", string>> } {
  const label = form.label.trim().replace(/\s+/g, " ");
  const said = (words: string) => words.trim().toLowerCase();
  const isTaken = others.some((one) => one.key !== field?.key && said(one.label) === said(label));
  const perPerson = field ? field.key.startsWith("item.") : form.perPerson;
  const options = form.type === "choice" ? form.choices : form.type === "person" ? form.groups : form.type === "fee" ? form.service : [];
  const usual = perPerson || form.type === "person" || form.type === "fee" ? "" : form.usual.trim();
  const help = perPerson ? "" : form.help.trim();
  const made: FieldDefinition = {
    key: field?.key ?? newFieldKey(label, taken, perPerson),
    label,
    type: form.type,
    ...(options.length > 0 ? { options } : {}),
    ...(help ? { help } : {}),
    ...(usual ? { usual } : {}),
    ...(form.needed ? {} : { optional: true as const }),
  };
  const wrong = usual ? fieldValueProblem(definitionSpec(made), usual) : null;
  const problems = {
    ...(label === "" ? { label: "Give the field a name, such as Loan amount." } : isTaken ? { label: "There is a field with this name already. Use that one from the menu, or choose another name." } : {}),
    ...(form.type === "choice" && options.length === 0 ? { choices: "Write what can be chosen, one on each line." } : {}),
    ...(wrong ? { usual: wrong } : {}),
  };
  return Object.keys(problems).length > 0 ? { problems } : { field: made };
}
