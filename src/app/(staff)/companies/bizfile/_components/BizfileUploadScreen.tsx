"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Card, Field, SelectInput, TextArea } from "@/components/ui";
import { BIZFILE_MODEL_CHOICES, BIZFILE_MODEL_LABELS } from "@/server/intake/extraction/bizfile-model-choice";
import { shouldSubmitBizfile } from "../_lib/should-submit-bizfile";
import { BizfileUploadForm } from "./BizfileUploadForm";

export interface BizfileUploadScreenProps {
  companies: { id: string; name: string }[];
  /** The company chosen in the top bar; the upload is for it and the settings card has no company picker. */
  scopeCompanyId: string | null;
  /** Only people who manage connectors choose the AI model; everyone else always gets Auto, so no AI vendor name shows. */
  canChooseModel: boolean;
}

// The Extraction settings card first (the choices to make before the file), then the upload card. The company is the top-bar company; only with none set does the
// settings card ask for one, and a file chosen before it waits until it is picked.
export function BizfileUploadScreen({ companies, scopeCompanyId, canChooseModel }: BizfileUploadScreenProps) {
  // A top-bar company that cannot be named is not used: the card asks for the company instead.
  const scopeName = companies.find((company) => company.id === scopeCompanyId)?.name;
  const scopedId = scopeName ? scopeCompanyId : null;
  const formRef = useRef<HTMLFormElement>(null);
  const [companyId, setCompanyId] = useState(scopedId ?? "");
  const [waitingFile, setWaitingFile] = useState<string | null>(null);

  function pickCompany(value: string) {
    setCompanyId(value);
    if (shouldSubmitBizfile(value, waitingFile !== null)) {
      setWaitingFile(null);
      formRef.current?.requestSubmit();
    }
  }

  return (
    <div className="co-stack">
      <Card title="Before you choose the file">
        {scopedId ? (
          <>
            <input type="hidden" name="companyId" form="bizfile-form" value={scopedId} />
            <p>{"For " + scopeName + " · change it in the top bar"}</p>
          </>
        ) : (
          <Field label="Company">
            <>
              {/* The picker sits outside the upload form, so its id goes in through a field tied to the form. */}
              <input type="hidden" name="companyId" form="bizfile-form" value={companyId} />
              <CompanyPicker
                name="companyChoice"
                required
                value={companyId}
                onChange={pickCompany}
                options={companies.map((company) => ({ value: company.id, label: company.name }))}
                emptyLabel="Choose a company"
              />
            </>
          </Field>
        )}
        {scopedId ? null : (
          <p className="foot-note">
            The company must already exist. For a new client, <Link href="/companies/new">add the company first</Link>, then upload its BizFile here.
          </p>
        )}
        {canChooseModel ? (
          <>
            <Field label="AI model">
              <SelectInput
                name="aiModel"
                form="bizfile-form"
                defaultValue="auto"
                options={BIZFILE_MODEL_CHOICES.map((choice) => ({ value: choice, label: BIZFILE_MODEL_LABELS[choice] }))}
              />
            </Field>
            <p className="foot-note">Auto uses the model set in Setup › Connectors. Choose a model before the file; it must be one the AI connector has set up.</p>
          </>
        ) : (
          <input type="hidden" name="aiModel" form="bizfile-form" value="auto" />
        )}
        <Field label="Additional context (optional)">
          <TextArea name="additionalContext" form="bizfile-form" rows={3} maxLength={500} placeholder="e.g. focus on shareholder details" />
        </Field>
        <p className="foot-note">Nothing on the company changes until you accept and apply each change in the intake inbox.</p>
      </Card>
      <section className="card">
        <BizfileUploadForm formRef={formRef} hasCompany={companyId !== ""} waitingFile={waitingFile} onWaiting={setWaitingFile} canOpenSetup={canChooseModel} />
      </section>
    </div>
  );
}
