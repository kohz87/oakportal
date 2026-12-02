"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Field, ProgressBar } from "@/components/ui";
import { sendOakcloudUpload } from "../_lib/send-oakcloud-upload";

// Uploads one .oakbackup file. The bytes stream to the server; the progress bar follows the upload.
export function ImportUploadForm() {
  const router = useRouter();
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("backup") as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file) {
      setError("Choose an Oakcloud backup file (.oakbackup).");
      return;
    }
    setError(null);
    setMessage(null);
    setProgress(0);
    const outcome = await sendOakcloudUpload(file, (fraction) => setProgress(fraction));
    setProgress(null);
    if (outcome.ok) {
      setMessage("Uploaded. Preview it below.");
      router.refresh();
    } else {
      setError(outcome.error);
    }
  }

  return (
    <form onSubmit={onSubmit} className="stack import-upload" noValidate>
      <Field label="Backup file (.oakbackup)">
        <input name="backup" type="file" accept=".oakbackup" required className="input" disabled={progress !== null} />
      </Field>
      <div className="acts">
        <Button type="submit" variant="primary" disabled={progress !== null}>Upload backup</Button>
        {message ? <span className="s" role="status">{message}</span> : null}
      </div>
      {progress !== null ? <ProgressBar value={Math.round(progress * 100)} label="Uploading" /> : null}
      {error ? <p role="alert" className="notice">{error}</p> : null}
    </form>
  );
}
