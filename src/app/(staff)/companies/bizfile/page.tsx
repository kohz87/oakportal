import type { Metadata } from "next";
import Link from "next/link";
import { Card, Field, PageHead, SelectInput, TextArea } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listVaultCompanyOptions } from "@/server/vault/list-vault-company-options";
import { BizfileUploadForm } from "./_components/BizfileUploadForm";

export const metadata: Metadata = { title: "Upload BizFile · Oakportal" };

// BizFile upload. Choosing a file uploads it for the company picked in the settings card. The file goes to the vault, AI reads the business profile, and every change waits in the intake inbox.
export default async function Page() {
  const ctx = await requireCtx();
  const companies = await listVaultCompanyOptions(ctx);
  return (
    <>
      <PageHead
        breadcrumb={<Link href="/companies">Companies</Link>}
        title="Upload BizFile"
        subtitle="AI reads the business profile; you review every change in the intake inbox before it is saved"
      />
      <div className="row">
        <section className="card grow co-top">
          <BizfileUploadForm />
        </section>
        <aside className="side-col">
          <Card title="Extraction settings">
            <Field label="Company">
              <SelectInput
                name="companyId"
                form="bizfile-form"
                required
                defaultValue=""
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
    </>
  );
}
