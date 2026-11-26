import type { SigningDocumentView, SigningFieldView } from "@/server/esigning/public/load-signing-session";
import { TextInput } from "@/components/ui/TextInput";

const TEXT_TYPES = new Set(["NAME", "COMPANY", "TITLE", "TEXT"]);

// One document with the fields that belong to this signer. Text answers are named field-<id>.
export function SignDocumentFields({ doc }: { doc: SigningDocumentView }) {
  const answerable = doc.fields.filter((f) => TEXT_TYPES.has(f.type) || f.type === "CHECKBOX");
  return (
    <div className="card">
      <b>{doc.fileName}</b>
      <span className="s">{doc.pageCount} page{doc.pageCount === 1 ? "" : "s"}</span>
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
