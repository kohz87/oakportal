import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { CONVERTER_VERSION } from "@/lib/templates/oak-doc/to-tiptap/converter-version";
import { WORD_TEMPLATE_MISMATCH, WORD_TEMPLATE_REFUSAL } from "@/lib/templates/word-template-notes";
import { getConversion } from "@/server/templates/convert-word/get-conversion";
import { readOlderConversion } from "@/server/templates/convert-word/read-older-conversion";
import { listConversions } from "@/server/templates/convert-word/list-conversions";
import { findWordTemplateStates } from "@/server/templates/find-word-template-states";
import { getTemplate } from "@/server/templates/get-template";
import { findTemplateSwitch } from "@/server/templates/switch/find-template-switch";
import { TemplateSwitchButton } from "../../_components/TemplateSwitchButton";
import { OlderConversionNote } from "../_components/OlderConversionNote";
import { ConversionReport } from "./_components/ConversionReport";
import { ConvertStart } from "./_components/ConvertStart";

export const metadata: Metadata = { title: "Oakportal version · Oakportal" };

// For a Word template: make an Oakportal version of it. For a template made that way: its report.
export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const ctx = await requireCtx();
  const template = await getTemplate(ctx, id).catch((err: unknown) => {
    if (err instanceof NotFoundError) notFound();
    throw err;
  });
  const home = "/setup/templates/" + template.id;
  const breadcrumb = <Link href="/setup/templates">Document templates</Link>;
  if (isOakDocTemplate(template.contentJson)) {
    const [states, made, canCreate] = await Promise.all([findWordTemplateStates(ctx, [template.id]), listConversions(ctx, template.id), ctx.actor !== "agent" && hasPermission(ctx, "templates", "create")]);
    const state = states.get(template.id)?.fileState ?? "missing";
    return (
      <>
        <PageHead back={home} breadcrumb={breadcrumb} title={template.name} subtitle="Word template." />
        <ConvertStart templateId={template.id} problem={state === "ready" ? null : state === "missing" ? WORD_TEMPLATE_REFUSAL : WORD_TEMPLATE_MISMATCH} canCreate={canCreate} made={made} />
      </>
    );
  }
  const conversion = await getConversion(ctx, template.id);
  if (!conversion) notFound();
  const canUpdate = ctx.actor !== "agent" && (await hasPermission(ctx, "templates", "update"));
  const older = await readOlderConversion(ctx, template.id, conversion);
  return (
    <>
      <PageHead
        back={home}
        breadcrumb={breadcrumb}
        title={template.name}
        subtitle={"Made from the Word template " + conversion.sourceName + "." + (template.isActive ? "" : " It is off until someone has checked it.")}
        actions={
          <>
            <ButtonLink href={home + "/convert/compare"} prefetch={false}>
              See both side by side
            </ButtonLink>
            <ButtonLink href={home}>Open the template</ButtonLink>
            {canUpdate ? <TemplateSwitchButton templateId={template.id} kind={(await findTemplateSwitch(ctx, template.id)).kind} primary={!template.isActive} /> : null}
          </>
        }
      />
      {older ? <OlderConversionNote way={older.way} /> : null}
      {!older && conversion.converter < CONVERTER_VERSION ? <p className="sub">Made with an earlier reading of Word files, so this report may not name every difference. Look at both side by side before you rely on it.</p> : null}
      <ConversionReport report={conversion.report} />
    </>
  );
}
