"use client";

import { useState } from "react";
import { FILE_NAME_VARIABLES, UPLOAD_FILE_NAME_VARIABLES } from "@/server/forms/file-name-variables";
import { FileNameBox } from "../../../_components/FileNameBox";

export interface UploadFileNameFieldProps {
  value: string;
  /** The questions whose answer can be inserted. */
  questions: readonly { key: string; label: string }[];
  /** Every question key of the form: all of them are names the text may use. */
  keys: readonly string[];
}

// The "File name" box of an upload question: the name each uploaded file is given when it is received.
export function UploadFileNameField({ value, questions, keys }: UploadFileNameFieldProps) {
  const [typed, setTyped] = useState(value);
  const variables = [...FILE_NAME_VARIABLES, ...UPLOAD_FILE_NAME_VARIABLES];
  return (
    <div className="stack tight">
      <FileNameBox
        label="File name"
        name="rule:uploadFileNameTemplate"
        value={typed}
        onChange={setTyped}
        variables={variables}
        questions={questions}
        known={[...variables.map((variable) => variable.name), ...keys]}
      />
      <p className="foot-note">Leave blank to keep the original name. The ending, such as .pdf, is added for you. Files already received show this name too.</p>
    </div>
  );
}
