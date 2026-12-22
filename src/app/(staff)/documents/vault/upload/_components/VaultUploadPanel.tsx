"use client";

import { useState } from "react";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Button, ButtonLink, Card, Field, SelectInput, UnsavedChangesGuard } from "@/components/ui";
import type { FinancialModelOptions } from "@/server/vault/financial/financial-types";
import { FinancialUploadOptionsPanel, type UploadOptionsValue } from "../../_components/financial/FinancialUploadOptionsPanel";
import { runUploadQueue } from "../_lib/run-upload-queue";
import { toPickedFile, type PickedFile } from "../_lib/add-picked-file";
import { shouldAutoStartUpload } from "../_lib/should-auto-start-upload";
import { waitingBytes } from "../_lib/waiting-bytes";
import { MAX_MERGE_BATCH_BYTES } from "@/server/vault/financial/financial-constants";
import { UploadChoiceChips } from "./UploadChoiceChips";
import { UploadReadingMenu } from "./UploadReadingMenu";
import { VaultDropZone } from "./VaultDropZone";
import { VaultFileRow } from "./VaultFileRow";

export interface VaultUploadPanelProps {
  companies: { id: string; name: string }[];
  categories: { value: string; label: string }[];
  models: FinancialModelOptions;
  /** The company chosen in the top bar, or "". */
  initialCompanyId?: string;
}

// Choose files, pick the company and category and the reading options, and send them.
export function VaultUploadPanel({ companies, categories, models, initialCompanyId = "" }: VaultUploadPanelProps) {
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [companyId, setCompanyId] = useState(initialCompanyId);
  const [category, setCategory] = useState("");
  const [options, setOptions] = useState<UploadOptionsValue>({
    // Automatic: the server reads with AI only for accounts payable and receivable uploads.
    aiMode: models.models.length > 0 ? "AUTO" : "NONE",
    model: "",
    additionalContext: "",
    merge: false,
  });
  const [running, setRunning] = useState(false);

  // Picked files are sent at once only when a company is chosen (the category and reading options are checked first).
  // With no company they wait for Start upload, so nothing is filed or read by AI without the client being named.
  // Files that cannot go together also stay waiting for the button below.
  function addFiles(list: File[]) {
    const stamp = Date.now();
    const picked = list.map((file, index) => toPickedFile(file, stamp + "-" + index + "-" + file.name));
    setFiles((current) => [...current, ...picked]);
    const tooBig = options.merge && waitingBytes(picked) > MAX_MERGE_BATCH_BYTES && picked.filter((item) => item.status === "waiting").length > 1;
    if (shouldAutoStartUpload(companyId, tooBig)) void start(picked);
  }

  function patch(key: string, change: Partial<PickedFile>) {
    setFiles((current) => current.map((item) => (item.key === key ? { ...item, ...change } : item)));
  }

  async function start(batch: PickedFile[]) {
    setRunning(true);
    await runUploadQueue(batch, { companyId, category, ...options }, (key, change) => patch(key, change));
    setRunning(false);
  }

  const waiting = files.filter((item) => item.status === "waiting").length;
  // Without an AI connector there is nothing to choose about reading, so those options are left out.
  const hasAi = models.models.length > 0;
  const sent = files.some((item) => item.status === "done" || item.status === "duplicate");
  const mergeTooBig = options.merge && waiting > 1 && waitingBytes(files) > MAX_MERGE_BATCH_BYTES;
  const change = (patch: Partial<UploadOptionsValue>) => setOptions((current) => ({ ...current, ...patch }));
  return (
    <div className="row">
    {/* Leaving while files are being sent would hide which of them arrived. */}
    <UnsavedChangesGuard dirty={running} />
    <section className="card grow">
      <div className="stack vault-panel vault-upload-form">
      <Field label="Company">
        <CompanyPicker name="companyId" options={companies.map((c) => ({ value: c.id, label: c.name }))} value={companyId} onChange={setCompanyId} emptyLabel="No company" />
      </Field>
      <Field label="Category">
        <SelectInput
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          options={[{ value: "", label: "Not set" }, ...categories]}
        />
      </Field>
      <VaultDropZone onFiles={addFiles} disabled={running} />
      <UploadChoiceChips value={options} disabled={running} hasAi={hasAi} onChange={change} />
      {files.length > 0 ? (
        <div className="list">
          {files.map((item) => (
            <VaultFileRow key={item.key} file={item} />
          ))}
        </div>
      ) : null}
      {waiting > 0 && !running && !companyId ? (
        <p className="foot-note" role="status">
          Pick the client first, or press Start upload to file these without one.
        </p>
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
        {running ? null : <ButtonLink href="/documents/vault">{sent ? "Open the vault" : "Cancel"}</ButtonLink>}
        {waiting > 0 && !running ? (
          <Button variant="primary" icon="upload" disabled={mergeTooBig} onClick={() => void start(files)}>
            Start upload
          </Button>
        ) : null}
      </div>
      </div>
    </section>
    {hasAi ? (
      <aside className="side-col">
        <Card title="Extraction" actions={<UploadReadingMenu value={options} disabled={running} onChange={change} />}>
          <FinancialUploadOptionsPanel models={models} value={options} disabled={running} onChange={change} />
        </Card>
      </aside>
    ) : null}
    </div>
  );
}
