"use client";

import { useState } from "react";
import { Button, Card, useToast } from "@/components/ui";
import { FILE_NAME_VARIABLES, UPLOAD_FILE_NAME_VARIABLES } from "@/server/forms/file-name-variables";
import { FileNameBox } from "../../../_components/FileNameBox";
import type { SettingsTabProps } from "../../_lib/build-settings-tab-props";
import { setFieldValidationAction } from "../../actions/set-field-validation-action";
import { SettingsSaveRow } from "./SettingsSaveRow";
import { useSettingsSave } from "./use-settings-save";

export interface FileNameSettingsCardProps {
  formId: string;
  pdfTemplate: SettingsTabProps["pdfTemplate"];
  questionKeys: SettingsTabProps["questionKeys"];
  fileNameQuestions: SettingsTabProps["fileNameQuestions"];
  uploadQuestions: SettingsTabProps["uploadQuestions"];
}

// "File names": the PDF name of a response, and the name of each uploaded file (one box per upload question). Parts of a name are
// written in square brackets and added with each box's "Insert" list.
export function FileNameSettingsCard({ formId, pdfTemplate, questionKeys, fileNameQuestions, uploadQuestions }: FileNameSettingsCardProps) {
  const pdf = useSettingsSave(formId, "file-names");
  const { toast } = useToast();
  const [template, setTemplate] = useState(pdfTemplate ?? "");
  const [uploads, setUploads] = useState<Record<string, string>>(() => Object.fromEntries(uploadQuestions.map((question) => [question.id, question.template ?? ""])));
  const [busy, setBusy] = useState<string | null>(null);
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});
  const pdfNames = FILE_NAME_VARIABLES.map((variable) => variable.name);
  const uploadNames = [...pdfNames, ...UPLOAD_FILE_NAME_VARIABLES.map((variable) => variable.name), ...questionKeys];
  const pdfDirty = template.trim() !== (pdfTemplate ?? "").trim();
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
        <FileNameBox
          label="PDF file name"
          value={template}
          onChange={setTemplate}
          variables={FILE_NAME_VARIABLES}
          questions={fileNameQuestions}
          known={[...pdfNames, ...questionKeys]}
        />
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
              const unchanged = value.trim() === (question.template ?? "").trim();
              return (
                <div key={question.id} className="stack">
                  <FileNameBox
                    label={"File name for " + question.label}
                    value={value}
                    onChange={(next) => setUploads((all) => ({ ...all, [question.id]: next }))}
                    variables={[...FILE_NAME_VARIABLES, ...UPLOAD_FILE_NAME_VARIABLES]}
                    questions={fileNameQuestions}
                    known={uploadNames}
                  />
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
