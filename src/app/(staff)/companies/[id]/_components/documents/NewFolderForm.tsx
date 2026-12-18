"use client";

import { useId, useState, type FormEvent } from "react";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { Button, Field, TextInput } from "@/components/ui";
import { newFolderNameProblem } from "@/lib/sharepoint/new-folder-name-problem";

export interface NewFolderFormProps {
  /** The folder the new one is made in (the one being browsed). */
  parentName: string;
  /** True when this is the one primary action of the dialog (no suggested folder to create). */
  primary: boolean;
  pending: boolean;
  onCreate(name: string): void;
}

// A name typed for a new folder inside the folder being browsed; Create and link makes it and links the company to it. A name SharePoint would
// change is refused in the field, before anything is sent.
export function NewFolderForm({ parentName, primary, pending, onCreate }: NewFolderFormProps) {
  const [name, setName] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const problemId = useId();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = newFolderNameProblem(name);
    setProblem(found);
    // Enter in the box must not get past a button that is off.
    if (found === null && !pending) onCreate(name.trim());
  };
  return (
    <form className="pk-new" onSubmit={submit} noValidate>
      <div className="pk-new-name">
        <Field label={"New folder in " + parentName}>
          <TextInput
            name="folderName"
            value={name}
            maxLength={255}
            aria-invalid={problem ? true : undefined}
            aria-describedby={problem ? problemId : undefined}
            onChange={(event) => {
              setName(event.target.value);
              setProblem(null);
            }}
          />
          <FieldMessages id={problemId} name="folderName"messages={problem ? [problem] : undefined} />
        </Field>
      </div>
      <Button type="submit" variant={primary ? "primary" : "default"} disabled={pending}>
        Create and link
      </Button>
    </form>
  );
}
