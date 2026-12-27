import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, PageHead } from "@/components/ui";
import { PdfLink } from "@/components/ui/PdfLink";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { readOakDocMetadata } from "@/lib/templates/oak-doc/read-oak-doc-metadata";
import { getConversion } from "@/server/templates/convert-word/get-conversion";
import { findWordTemplateStates } from "@/server/templates/find-word-template-states";
import { getTemplate } from "@/server/templates/get-template";
import { GeneratedPdfPreview } from "../../../../../documents/generated/[id]/_components/GeneratedPdfPreview";
import { wordSampleProblem } from "../_lib/word-sample-problem";

export const metadata: Metadata = { title: "Side by side · Oakportal" };

// The Word template and its Oakportal version beside each other, both filled in for the sample company.
export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const ctx = await requireCtx();
  const missing = (err: unknown) => {
    if (err instanceof NotFoundError) return null;
    throw err;
  };
  const template = await getTemplate(ctx, id).catch(missing);
  const conversion = template ? await getConversion(ctx, template.id) : null;
  if (!template || !conversion) notFound();
  const source = await getTemplate(ctx, conversion.sourceTemplateId).catch(missing);
  const problem = wordSampleProblem(source ? (await findWordTemplateStates(ctx, [source.id])).get(source.id) : undefined);
  const replaced = source !== null && readOakDocMetadata(source.contentJson)?.sha256 !== conversion.sourceSha256;
  const made = "/setup/templates/" + template.id;
  const wordPdf = "/setup/templates/" + conversion.sourceTemplateId + "/convert/word-pdf";
  return (
    <>
      <PageHead
        back={made + "/convert"}
        breadcrumb={<Link href="/setup/templates">Document templates</Link>}
        title={template.name}
        subtitle="Both filled in for the sample company. Questions nobody has answered stay blank."
      />
      <div className="grid">
        <Card
          title="Word template"
          subtitle={replaced ? "Its Word file was replaced after this version was made." : conversion.sourceName}
          actions={
            problem ? null : (
              <PdfLink className="btn sm" href={wordPdf}>
                Open PDF
              </PdfLink>
            )
          }
        >
          {problem ? <p className="mut">{problem}</p> : <GeneratedPdfPreview src={wordPdf} />}
        </Card>
        <Card
          title="Oakportal version"
          subtitle={template.name}
          actions={
            <PdfLink className="btn sm" href={made + "/preview"}>
              Open PDF
            </PdfLink>
          }
        >
          <GeneratedPdfPreview src={made + "/preview"} />
        </Card>
      </div>
    </>
  );
}
