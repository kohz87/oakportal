import type { Metadata } from "next";
import Link from "next/link";
import { Button, Card, Field, Icon, PageHead, SelectInput, TextArea } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";

export const metadata: Metadata = { title: "Upload BizFile · Oakportal" };

const NOTE = "Reading BizFile comes with the document intake (Phase 3).";
const AI_MODELS = ["Auto (recommended)", "Mistral OCR", "GPT", "Claude", "Gemini"];

// BizFile upload screen. Reading the file needs the document intake, so the upload is disabled for now.
export default async function Page() {
  await requireCtx();
  return (
    <>
      <PageHead
        breadcrumb={<Link href="/companies">Companies</Link>}
        title="Upload BizFile"
        subtitle="AI reads the business profile; you review every change in the intake inbox before it is saved"
      />
      <div className="row">
        <section className="card grow co-top">
          <div className="drop" aria-disabled="true">
            <Icon name="upload" size={26} />
            <b>Drop a BizFile here, or choose a file</b>
            <span className="foot-note">PDF or image, up to 10 MB</span>
          </div>
          <div className="acts co-center">
            <Button icon="upload" disabled>
              Choose file
            </Button>
          </div>
          <p className="foot-note">{NOTE}</p>
        </section>
        <aside className="side-col">
          <Card title="Extraction settings">
            <Field label="AI model">
              <SelectInput disabled options={AI_MODELS} defaultValue={AI_MODELS[0]} />
            </Field>
            <Field label="Additional context (optional)">
              <TextArea disabled rows={3} placeholder="For example: focus on shareholder details" />
            </Field>
          </Card>
        </aside>
      </div>
    </>
  );
}
