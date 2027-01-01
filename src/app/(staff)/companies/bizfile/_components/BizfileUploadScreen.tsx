"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Button, Card, Field, SelectInput, TextArea } from "@/components/ui";
import { BIZFILE_MODEL_CHOICES, BIZFILE_MODEL_LABELS } from "@/server/intake/extraction/bizfile-model-choice";
import { shouldSubmitBizfile } from "../_lib/should-submit-bizfile";
import { NEW_COMPANY_CHOICE, NEW_COMPANY_CHOICE_LABEL } from "../_lib/new-company-choice";
import { startingCompanyChoice } from "../_lib/starting-company-choice";
import { BizfileUploadForm } from "./BizfileUploadForm";

export interface BizfileUploadScreenProps {
  companies: { id: string; name: string }[];
  /** The company chosen in the top bar; the upload is for it and the settings card has no company picker. */
  scopeCompanyId: string | null;
  /** Only people who manage connectors choose the AI model; everyone else always gets Auto, so no AI vendor name shows. */
  canChooseModel: boolean;
  /** Only people who may create companies are offered "New company (read from this BizFile)". */
  canCreateCompany?: boolean;
  /** Open with New company already chosen (the "From BizFile" links). */
  startWithNew?: boolean;
}

// The Extraction settings card first (the choices to make before the file), then the upload card. The company is the top-bar company; only with none set does the
// settings card ask for one, and a file chosen before it waits until it is picked.
export function BizfileUploadScreen({ companies, scopeCompanyId, canChooseModel, canCreateCompany = false, startWithNew = false }: BizfileUploadScreenProps) {
  // A top-bar company that cannot be named is not used: the card asks for the company instead.
  const scopeName = companies.find((company) => company.id === scopeCompanyId)?.name;
  const scopedId = scopeName ? scopeCompanyId : null;
  const formRef = useRef<HTMLFormElement>(null);
  const [companyId, setCompanyId] = useState(startingCompanyChoice({ scopedCompanyId: scopedId, startWithNew, canCreateCompany }));
  const [waitingFile, setWaitingFile] = useState<string | null>(null);

  function pickCompany(value: string) {
    // Before the form is sent: it reads the company from its hidden field.
    flushSync(() => setCompanyId(value));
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
            <input type="hidden" name="companyId" form="bizfile-form" value={companyId} />
            {companyId === NEW_COMPANY_CHOICE ? <p>{NEW_COMPANY_CHOICE_LABEL}</p> : <p>{"For " + scopeName + " · change it in the top bar"}</p>}
            {canCreateCompany ? (
              <div>
                <Button size="sm" onClick={() => setCompanyId(companyId === NEW_COMPANY_CHOICE ? scopedId : NEW_COMPANY_CHOICE)}>
                  {companyId === NEW_COMPANY_CHOICE ? "Use the top-bar company instead" : "Read it as a new company instead"}
                </Button>
              </div>
            ) : null}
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
                options={[...(canCreateCompany ? [{ value: NEW_COMPANY_CHOICE, label: NEW_COMPANY_CHOICE_LABEL }] : []), ...companies.map((company) => ({ value: company.id, label: company.name }))]}
                emptyLabel="Choose a company"
              />
            </>
          </Field>
        )}
        {scopedId ? null : (
          <p className="foot-note">
            {canCreateCompany ? (
              "To add a client that is not in Oakportal yet, choose New company. It is created only when you approve it in the intake inbox."
            ) : (
              <>
                The company must already exist. For a new client, <Link href="/companies/new">add the company first</Link>, then upload its BizFile here.
              </>
            )}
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
        <p className="foot-note">
          {companyId === NEW_COMPANY_CHOICE
            ? "Nothing is created until you review what was read in the intake inbox and press Create company."
            : "Nothing on the company changes until you accept and apply each change in the intake inbox."}
        </p>
      </Card>
      <section className="card">
        <BizfileUploadForm formRef={formRef} hasCompany={companyId !== ""} waitingFile={waitingFile} onWaiting={setWaitingFile} canOpenSetup={canChooseModel} />
      </section>
    </div>
  );
}
