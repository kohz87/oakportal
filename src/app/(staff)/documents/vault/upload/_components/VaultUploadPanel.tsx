"use client";

import { useState } from "react";
import { Button, Card, Field, SelectInput } from "@/components/ui";
import type { FinancialModelOptions } from "@/server/vault/financial/financial-types";
import { FinancialUploadOptionsPanel, type UploadOptionsValue } from "../../_components/financial/FinancialUploadOptionsPanel";
import { runUploadQueue } from "../_lib/run-upload-queue";
import { toPickedFile, type PickedFile } from "../_lib/add-picked-file";
import { waitingBytes } from "../_lib/waiting-bytes";
import { MAX_MERGE_BATCH_BYTES } from "@/server/vault/financial/financial-constants";
import { UploadChoiceChips } from "./UploadChoiceChips";
import { VaultDropZone } from "./VaultDropZone";
import { VaultFileRow } from "./VaultFileRow";

export interface VaultUploadPanelProps {
  companies: { id: string; name: string }[];
  categories: { value: string; label: string }[];
  models: FinancialModelOptions;
}

// Choose files, pick the company and category and the reading options, and send them.
export function VaultUploadPanel({ companies, categories, models }: VaultUploadPanelProps) {
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [category, setCategory] = useState("");
  const [options, setOptions] = useState<UploadOptionsValue>({
    // Automatic: the server reads with AI only for accounts payable and receivable uploads.
    aiMode: models.models.length > 0 ? "AUTO" : "NONE",
    model: "",
    additionalContext: "",
    merge: false,
  });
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
    await runUploadQueue(files, { companyId, category, ...options }, (key, change) => patch(key, change));
    setRunning(false);
  }

  const waiting = files.filter((item) => item.status === "waiting").length;
  const mergeTooBig = options.merge && waiting > 1 && waitingBytes(files) > MAX_MERGE_BATCH_BYTES;
  const change = (patch: Partial<UploadOptionsValue>) => setOptions((current) => ({ ...current, ...patch }));
  return (
    <div className="row">
    <section className="card grow">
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
      <UploadChoiceChips value={options} disabled={running} onChange={change} />
      {files.length > 0 ? (
        <div className="list">
          {files.map((item) => (
            <VaultFileRow key={item.key} file={item} />
          ))}
        </div>
      ) : null}
      {mergeTooBig ? (
        <div className="stack" role="alert">
          <p>
            These files add up to {(waitingBytes(files) / (1024 * 1024)).toFixed(1)} MB. Files sent together to be merged can be at most 28 MB in all.
          </p>
          <Button onClick={() => setOptions((current) => ({ ...current, merge: false }))}>Send the files one at a time, without merging</Button>
        </div>
      ) : null}
      <div className="acts">
        <Button variant="primary" icon="upload" disabled={running || waiting === 0 || mergeTooBig} onClick={() => void start()}>
          {running ? "Uploading…" : "Start upload"}
        </Button>
      </div>
      </div>
    </section>
    <aside className="side-col">
      <Card title="Extraction">
        <FinancialUploadOptionsPanel models={models} value={options} disabled={running} onChange={change} />
      </Card>
    </aside>
    </div>
  );
}
