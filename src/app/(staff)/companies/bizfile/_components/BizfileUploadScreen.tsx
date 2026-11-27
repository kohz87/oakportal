"use client";

import { useRef, useState } from "react";
import { Card, Field, SelectInput, TextArea } from "@/components/ui";
import { shouldSubmitBizfile } from "../_lib/should-submit-bizfile";
import { BizfileUploadForm } from "./BizfileUploadForm";

export interface BizfileUploadScreenProps {
  companies: { id: string; name: string }[];
}

// The upload card and the Extraction settings card. They share the company: a file chosen before the company waits,
// and choosing the company then sends it.
export function BizfileUploadScreen({ companies }: BizfileUploadScreenProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [companyId, setCompanyId] = useState("");
  const [waitingFile, setWaitingFile] = useState<string | null>(null);

  function pickCompany(value: string) {
    setCompanyId(value);
    if (shouldSubmitBizfile(value, waitingFile !== null)) {
      setWaitingFile(null);
      formRef.current?.requestSubmit();
    }
  }

  return (
    <div className="row">
      <section className="card grow co-top">
        <BizfileUploadForm formRef={formRef} hasCompany={companyId !== ""} waitingFile={waitingFile} onWaiting={setWaitingFile} />
      </section>
      <aside className="side-col">
        <Card title="Extraction settings">
          <Field label="Company">
            <SelectInput
              name="companyId"
              form="bizfile-form"
              required
              value={companyId}
              onChange={(event) => pickCompany(event.target.value)}
              options={[{ value: "", label: "Choose a company" }, ...companies.map((company) => ({ value: company.id, label: company.name }))]}
            />
          </Field>
          <Field label="AI model">
            <SelectInput
              name="aiModel"
              disabled
              defaultValue="auto"
              options={[
                { value: "auto", label: "Auto (recommended)" },
                { value: "mistral", label: "Mistral OCR" },
                { value: "gpt", label: "GPT" },
                { value: "claude", label: "Claude" },
                { value: "gemini", label: "Gemini" },
              ]}
            />
          </Field>
          <p className="foot-note">The model is chosen in Setup › Connectors. Picking one here comes after launch.</p>
          <Field label="Additional context (optional)">
            <TextArea name="additionalContext" form="bizfile-form" rows={3} maxLength={500} placeholder="For example: focus on shareholder details" />
          </Field>
          <p className="foot-note">Nothing on the company changes until you accept and apply each change in the intake inbox.</p>
        </Card>
      </aside>
    </div>
  );
}
