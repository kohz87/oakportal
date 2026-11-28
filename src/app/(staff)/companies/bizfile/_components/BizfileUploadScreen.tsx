"use client";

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
}

// The upload card and the Extraction settings card. The company is the top-bar company; only with none set does the
// card ask for one, and a file chosen before it waits until it is picked.
export function BizfileUploadScreen({ companies, scopeCompanyId }: BizfileUploadScreenProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [companyId, setCompanyId] = useState(scopeCompanyId ?? "");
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
          {scopeCompanyId ? (
            <input type="hidden" name="companyId" form="bizfile-form" value={scopeCompanyId} />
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
          <Field label="AI model">
            <SelectInput
              name="aiModel"
              form="bizfile-form"
              defaultValue="auto"
              options={BIZFILE_MODEL_CHOICES.map((choice) => ({ value: choice, label: BIZFILE_MODEL_LABELS[choice] }))}
            />
          </Field>
          <p className="foot-note">Auto uses the model set in Setup › Connectors. Choose a model before the file; it must be one the AI connector has set up.</p>
          <Field label="Additional context (optional)">
            <TextArea name="additionalContext" form="bizfile-form" rows={3} maxLength={500} placeholder="For example: focus on shareholder details" />
          </Field>
          <p className="foot-note">Nothing on the company changes until you accept and apply each change in the intake inbox.</p>
        </Card>
      </aside>
    </div>
  );
}
