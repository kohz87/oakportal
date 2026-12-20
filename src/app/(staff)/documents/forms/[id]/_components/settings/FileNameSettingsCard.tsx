"use client";

import { useState } from "react";
import { Button, Card, Field, FieldWarning, TextInput, useToast } from "@/components/ui";
import { FILE_NAME_VARIABLES, UPLOAD_FILE_NAME_VARIABLES } from "@/server/forms/file-name-variables";
import type { SettingsTabProps } from "../../_lib/build-settings-tab-props";
import { setFieldValidationAction } from "../../actions/set-field-validation-action";
import { SettingsSaveRow } from "./SettingsSaveRow";
import { useSettingsSave } from "./use-settings-save";

export interface FileNameSettingsCardProps {
  formId: string;
  pdfTemplate: SettingsTabProps["pdfTemplate"];
  questionKeys: SettingsTabProps["questionKeys"];
  uploadQuestions: SettingsTabProps["uploadQuestions"];
}

// "File names": the PDF name of a response, and the name of each uploaded file (one box per upload question). Placeholders are
// written in square brackets. A placeholder we do not know is flagged but still saved, as the names render empty.
export function FileNameSettingsCard({ formId, pdfTemplate, questionKeys, uploadQuestions }: FileNameSettingsCardProps) {
  const pdf = useSettingsSave(formId, "file-names");
  const { toast } = useToast();
  const [template, setTemplate] = useState(pdfTemplate ?? "");
  const [uploads, setUploads] = useState<Record<string, string>>(() => Object.fromEntries(uploadQuestions.map((question) => [question.id, question.template ?? ""])));
  const [busy, setBusy] = useState<string | null>(null);
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});
  const pdfNames = FILE_NAME_VARIABLES.map((variable) => variable.name);
  const uploadNames = [...pdfNames, ...UPLOAD_FILE_NAME_VARIABLES.map((variable) => variable.name), ...questionKeys];
  const placeholdersOf = (text: string): string[] => [...new Set([...text.matchAll(/\[([^[\]]*)\]/g)].map((match) => match[1]!))];
  const unknownIn = (text: string, known: string[]): string[] => placeholdersOf(text).filter((name) => !known.includes(name));
  const pdfUnknown = unknownIn(template, [...pdfNames, ...questionKeys]);
  const pdfDirty = template.trim() !== (pdfTemplate ?? "").trim();
  const insert = (name: string) => setTemplate((value) => value + (value === "" || value.endsWith(" ") ? "" : " ") + "[" + name + "]");
  const saveUpload = async (question: SettingsTabProps["uploadQuestions"][number]) => {
    const value = (uploads[question.id] ?? "").trim();
    setBusy(question.id);
    setUploadErrors((errors) => ({ ...errors, [question.id]: "" }));
    try {
      const result = await setFieldValidationAction({ formId, fieldId: question.id, patch: { uploadFileNameTemplate: value === "" ? null : value } });
      if (result?.ok) toast("Saved", { key: "file-name-" + question.id });
      else setUploadErrors((errors) => ({ ...errors, [question.id]: result?.ok === false ? result.error : "Could not save. Try again." }));
    } finally {
      setBusy(null);
    }
  };
  return (
    <Card title="File names" subtitle="The names of the PDF and of uploaded files">
      <div className="stack">
        <Field label="PDF file name">
          <TextInput value={template} maxLength={240} onChange={(event) => setTemplate(event.target.value)} />
        </Field>
        <ul className="stack">
          {FILE_NAME_VARIABLES.map((variable) => (
            <li key={variable.name} className="row-center">
              <button type="button" className="chip" onClick={() => insert(variable.name)}>
                {"[" + variable.name + "]"}
              </button>
              <span className="foot-note">{variable.description}</span>
            </li>
          ))}
          {questionKeys.map((key) => (
            <li key={"question-" + key} className="row-center">
              <button type="button" className="chip" onClick={() => insert(key)}>
                {"[" + key + "]"}
              </button>
              <span className="foot-note">The answer to this question</span>
            </li>
          ))}
        </ul>
        <FieldWarning>{pdfUnknown.length === 0 ? null : "Not a name we know: " + pdfUnknown.map((name) => "[" + name + "]").join(", ") + ". It will show as nothing."}</FieldWarning>
        <SettingsSaveRow
          pending={pdf.pending}
          dirty={pdfDirty}
          error={pdf.error}
          onSave={() => pdf.save({ fileNaming: { pdfTemplate: template.trim() === "" ? null : template.trim() } })}
          onReset={() => setTemplate(pdfTemplate ?? "")}
        />
        {uploadQuestions.length > 0 ? (
          <div className="stack">
            <h3>Uploaded files</h3>
            {uploadQuestions.map((question) => {
              const value = uploads[question.id] ?? "";
              const unknown = unknownIn(value, uploadNames);
              const unchanged = value.trim() === (question.template ?? "").trim();
              return (
                <div key={question.id} className="stack">
                  <Field label={"File name for " + question.label}>
                    <TextInput
                      value={value}
                      maxLength={240}
                      onChange={(event) => setUploads((all) => ({ ...all, [question.id]: event.target.value }))}
                    />
                  </Field>
                  <p className="foot-note">Uploaded files can also use the upload placeholders, such as [original_basename] and [file_index].</p>
                  <FieldWarning>{unknown.length === 0 ? null : "Not a name we know: " + unknown.map((name) => "[" + name + "]").join(", ") + ". It will show as nothing."}</FieldWarning>
                  <div className="row-center">
                    <Button variant="primary" disabled={busy === question.id || unchanged} onClick={() => saveUpload(question)}>
                      Save file name
                    </Button>
                    {uploadErrors[question.id] ? (
                      <p className="form-error" role="alert">
                        {uploadErrors[question.id]}
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
