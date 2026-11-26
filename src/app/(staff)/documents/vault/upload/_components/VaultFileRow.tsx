import Link from "next/link";
import { ProgressBar, Pill } from "@/components/ui";
import type { PickedFile } from "../_lib/add-picked-file";
import { uploadProgress } from "../_lib/upload-progress";

const LABEL: Record<PickedFile["status"], string> = {
  waiting: "Waiting",
  uploading: "Uploading",
  done: "Filed",
  duplicate: "Filed, possible duplicate",
  failed: "Not filed",
};

// One file in the upload list, with its own progress bar and outcome.
export function VaultFileRow({ file }: { file: PickedFile }) {
  const tone = file.status === "failed" ? "red" : file.status === "duplicate" ? "violet" : file.status === "done" ? "green" : "grey";
  return (
    <div className="li">
      <span className="a">
        <b>{file.name}</b>
        {file.note ? <span className="mut">{file.note}</span> : null}
        {file.error ? <span className="vault-bin">{file.error}</span> : null}
        {file.documentId ? <Link href={"/documents/vault/" + file.documentId}>Open in the vault</Link> : null}
        <ProgressBar value={uploadProgress(file.status)} label={file.name + ": " + LABEL[file.status]} />
      </span>
      <Pill tone={tone}>{LABEL[file.status]}</Pill>
    </div>
  );
}
