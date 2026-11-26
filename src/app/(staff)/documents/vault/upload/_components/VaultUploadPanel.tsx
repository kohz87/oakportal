"use client";

import { useState } from "react";
import { Button, Field, SelectInput } from "@/components/ui";
import { runUploadQueue } from "../_lib/run-upload-queue";
import { toPickedFile, type PickedFile } from "../_lib/add-picked-file";
import { VaultDropZone } from "./VaultDropZone";
import { VaultFileRow } from "./VaultFileRow";

export interface VaultUploadPanelProps {
  companies: { id: string; name: string }[];
  categories: { value: string; label: string }[];
}

// Choose files, pick the company and category, and send them one at a time.
export function VaultUploadPanel({ companies, categories }: VaultUploadPanelProps) {
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [category, setCategory] = useState("");
  const [running, setRunning] = useState(false);

  function addFiles(list: File[]) {
    const stamp = Date.now();
    setFiles((current) => [...current, ...list.map((file, index) => toPickedFile(file, stamp + "-" + index + "-" + file.name))]);
  }

  function patch(key: string, change: Partial<PickedFile>) {
    setFiles((current) => current.map((item) => (item.key === key ? { ...item, ...change } : item)));
  }

  async function start() {
    setRunning(true);
    await runUploadQueue(files, { companyId, category }, (key, change) => patch(key, change));
    setRunning(false);
  }

  const waiting = files.filter((item) => item.status === "waiting").length;
  return (
    <div className="stack vault-panel">
      <Field label="Company">
        <SelectInput
          value={companyId}
          onChange={(event) => setCompanyId(event.target.value)}
          options={[{ value: "", label: "No company" }, ...companies.map((c) => ({ value: c.id, label: c.name }))]}
        />
      </Field>
      <Field label="Category">
        <SelectInput
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          options={[{ value: "", label: "Not set" }, ...categories]}
        />
      </Field>
      <VaultDropZone onFiles={addFiles} disabled={running} />
      {files.length > 0 ? (
        <div className="list">
          {files.map((item) => (
            <VaultFileRow key={item.key} file={item} />
          ))}
        </div>
      ) : null}
      <div className="acts">
        <Button variant="primary" icon="upload" disabled={running || waiting === 0} onClick={() => void start()}>
          {running ? "Uploading…" : "Start upload"}
        </Button>
      </div>
    </div>
  );
}
