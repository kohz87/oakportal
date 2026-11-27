import type { SigningDocumentView, SigningFieldView } from "@/server/esigning/public/load-signing-session";
import { TextInput } from "@/components/ui/TextInput";

const TEXT_TYPES = new Set(["NAME", "COMPANY", "TITLE", "TEXT"]);

// One document with the fields that belong to this signer. Text answers are named field-<id>.
export function SignDocumentFields({ doc }: { doc: SigningDocumentView }) {
  const answerable = doc.fields.filter((f) => TEXT_TYPES.has(f.type) || f.type === "CHECKBOX");
  // A document with nothing to type or tick adds no block: the pages above already show its name.
  if (answerable.length === 0) return null;
  return (
    <div className="auth-f">
      <b>{doc.fileName}</b>
      {answerable.map((f: SigningFieldView) =>
        f.type === "CHECKBOX" ? (
          <label key={f.id} className="esg-check">
            <input type="checkbox" name={"field-" + f.id} value="on" defaultChecked={f.value === "on"} />
            {f.label ?? "Tick to confirm"}
          </label>
        ) : (
          <label key={f.id} className="field">
            {f.label ?? "Answer"}
            <TextInput name={"field-" + f.id} defaultValue={f.value ?? ""} required={f.required} />
          </label>
        ),
      )}
    </div>
  );
}
