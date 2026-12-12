import type { SigningDocumentView } from "@/server/esigning/public/load-signing-session";
import type { FieldProblem } from "@/server/esigning/public/plan-field-values";
import { TextInput } from "@/components/ui/TextInput";
import { fieldProblemText } from "../_lib/field-problem-text";
import type { SignerFieldEntry } from "../_lib/order-signer-fields";

const TEXT_TYPES = new Set(["NAME", "COMPANY", "TITLE", "TEXT"]);

export interface SignDocumentFieldsProps {
  doc: SigningDocumentView;
  // This signer's fields in reading order, from orderSignerFields.
  entries: SignerFieldEntry[];
  problems: FieldProblem[];
}

// One document with the fields that belong to this signer, each with its name, page and a jump to its box. Text answers
// are named field-<id>. No maxLength on the inputs: it would silently cut a pasted answer.
export function SignDocumentFields({ doc, entries, problems }: SignDocumentFieldsProps) {
  const fields = new Map(doc.fields.map((f) => [f.id, f]));
  const answerable = entries.filter((e) => e.documentId === doc.id && (TEXT_TYPES.has(e.type) || e.type === "CHECKBOX"));
  // A document with nothing to type or tick adds no block: the pages above already show its name.
  if (answerable.length === 0) return null;
  return (
    <div className="auth-f">
      <b>{doc.fileName}</b>
      {answerable.map((entry) => {
        const field = fields.get(entry.id)!;
        const problem = problems.find((p) => p.fieldId === entry.id);
        const text = entry.type !== "CHECKBOX";
        const inputId = "answer-" + entry.id;
        const whereId = "where-" + entry.id;
        const hintId = "hint-" + entry.id;
        const errorId = "error-" + entry.id;
        const describedBy = [whereId, text ? hintId : "", problem ? errorId : ""].filter(Boolean).join(" ");
        return (
          <div key={entry.id} className="sgn-field">
            {text ? (
              <label className="field">
                {entry.name + (field.required ? " (required)" : "")}
                <TextInput
                  id={inputId}
                  name={"field-" + entry.id}
                  defaultValue={field.value ?? ""}
                  required={field.required}
                  aria-invalid={problem ? true : undefined}
                  aria-describedby={describedBy}
                />
              </label>
            ) : (
              <label className="esg-check">
                <input
                  type="checkbox"
                  id={inputId}
                  name={"field-" + entry.id}
                  value="on"
                  defaultChecked={field.value === "on"}
                  required={field.required}
                  aria-invalid={problem ? true : undefined}
                  aria-describedby={describedBy}
                />
                {entry.name + (field.required ? " (required)" : "")}
              </label>
            )}
            <span className="sgn-where">
              <span id={whereId}>
                {entry.where} of {entry.documentName}
              </span>
              <a href={"#box-" + entry.id} aria-label={"Show " + entry.name + " on " + entry.where.toLowerCase() + " of " + entry.documentName}>
                Show on page
              </a>
            </span>
            {text ? (
              <span id={hintId} className="foot-note">
                Up to 500 characters, and it must fit its box on the page
              </span>
            ) : null}
            {problem ? (
              <p id={errorId} className="form-error full" role="alert">
                {fieldProblemText(problem.why, entry)}
              </p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
