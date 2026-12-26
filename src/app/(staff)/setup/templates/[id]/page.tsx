import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, Icon, PageHead } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonClasses";
import { formatBytes } from "@/lib/backup/format-bytes";
import { hasPermission } from "@/lib/permissions/has-permission";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { readOakDocMetadata } from "@/lib/templates/oak-doc/read-oak-doc-metadata";
import { WORD_TEMPLATE_EDIT_REFUSAL, WORD_TEMPLATE_LABEL, WORD_TEMPLATE_OFF } from "@/lib/templates/word-template-notes";
import { isBlankBlock } from "@/lib/templates/is-blank-block";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { hasResolutionSlot } from "@/lib/templates/resolutions/has-resolution-slot";
import { readResolutionPreset } from "@/lib/templates/resolutions/read-resolution-preset";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import { takesSubject } from "@/lib/templates/resolutions/takes-subject";
import { listSections } from "@/lib/templates/sections/list-sections";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { getTemplate } from "@/server/templates/get-template";
import { checkWordTemplateNeeds } from "@/server/templates/check-word-template-needs";
import { getConversion } from "@/server/templates/convert-word/get-conversion";
import { readOlderConversion } from "@/server/templates/convert-word/read-older-conversion";
import { decidePreviewSections } from "@/server/templates/decide-preview-sections";
import { findWordTemplateStates } from "@/server/templates/find-word-template-states";
import { listPartials } from "@/server/templates/list-partials";
import { loadTemplateFieldSpecs } from "@/server/templates/load-template-field-specs";
import { printsDirectorsFees } from "@/server/templates/prints-directors-fees";
import { findTemplateSwitch } from "@/server/templates/switch/find-template-switch";
import { workspaceMargins } from "@/server/templates/workspace-margins";
import { TemplateMoreMenu } from "../_components/TemplateMoreMenu";
import { TemplateSwitchButton } from "../_components/TemplateSwitchButton";
import { CloseOlderConversion } from "./_components/CloseOlderConversion";
import { FieldTypesCard } from "./_components/FieldTypesCard";
import { OlderConversionNote } from "./_components/OlderConversionNote";
import { PreviewWithSections } from "./_components/PreviewWithSections";
import { TemplateEditor } from "./_components/TemplateEditor";
import { TemplateResolutionsCard } from "./_components/TemplateResolutionsCard";
import { TemplateVersionProvider } from "./_components/TemplateVersionProvider";
import { WordTemplateCard } from "./_components/WordTemplateCard";

export const metadata: Metadata = { title: "Edit template · Oakportal" };

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const ctx = await requireCtx();
  const template = await getTemplate(ctx, id).catch((err: unknown) => {
    if (err instanceof NotFoundError) notFound();
    throw err;
  });
  const word = isOakDocTemplate(template.contentJson);
  const partials = word ? [] : await listPartials(ctx);
  const metadata = readOakDocMetadata(template.contentJson);
  const fileState = word ? ((await findWordTemplateStates(ctx, [template.id])).get(template.id)?.fileState ?? "missing") : "missing";
  const needs = word ? await checkWordTemplateNeeds(template.contentJson) : [];
  const canUpdate = ctx.actor !== "agent" && (await hasPermission(ctx, "templates", "update"));
  const canCreate = ctx.actor !== "agent" && (await hasPermission(ctx, "templates", "create"));
  const canDelete = ctx.actor !== "agent" && (await hasPermission(ctx, "templates", "delete"));
  const switchKind = canUpdate ? (await findTemplateSwitch(ctx, template.id)).kind : undefined;
  // Taking the place of the Word template, or of another version of it, is what a version made from one is waiting for, so it is a button; the rest is in the menu.
  const useThis = switchKind === "use" || switchKind === "replace" ? <TemplateSwitchButton templateId={template.id} kind={switchKind} /> : null;
  const menu = canCreate || switchKind || canDelete ? <TemplateMoreMenu templateId={template.id} name={template.name} canDuplicate={canCreate} switchKind={useThis ? undefined : switchKind} canDelete={canDelete} afterBin="/setup/templates" /> : null;
  const fieldSpecs = await loadTemplateFieldSpecs(ctx, template);
  // The place for the resolutions is no question: they have a card of their own.
  const ownSpecs = hasResolutionSlot(template.contentJson) ? fieldSpecs.filter((spec) => spec.key !== RESOLUTIONS_TEXT_KEY) : fieldSpecs;
  const asksYear = !word && (await printsDirectorsFees(ctx, template));
  const history = <ButtonLink href={"/setup/templates/" + template.id + "/history"}>History</ButtonLink>;
  const sections = isTiptapNode(template.contentJson) ? listSections(template.contentJson).map((section) => section.attrs) : [];
  const decisions = sections.length > 0 ? await decidePreviewSections(ctx, sections) : [];
  const conversion = word ? null : await getConversion(ctx, template.id);
  const older = conversion ? await readOlderConversion(ctx, template.id, conversion) : null;
  const previewHref = "/setup/templates/" + template.id + "/preview";
  return (
    <TemplateVersionProvider version={template.version}>
      <PageHead
        back="/setup/templates"
        breadcrumb={<Link href="/setup/templates">Document templates</Link>}
        title={template.name}
        subtitle={(template.isActive ? "" : "Turned off, so it can't be picked for new documents. ") + (word ? WORD_TEMPLATE_LABEL + "." : "Fields such as Company name fill in from the company record.")}
        actions={
          word ? (
            <>
              {history}
              <ButtonLink href={"/setup/templates/" + template.id + "/convert"}>Make an Oakportal version</ButtonLink>
              {menu}
            </>
          ) : (
            // A plain link on purpose: the preview builds a PDF in Chromium, so it must never be prefetched.
            <>
              {history}
              {conversion ? <ButtonLink href={"/setup/templates/" + template.id + "/convert"}>Conversion report</ButtonLink> : null}
              {sections.length > 0 ? (
                <PreviewWithSections href={previewHref} sections={sections} decisions={decisions} />
              ) : (
                <a href={previewHref} target="_blank" rel="noopener" className={buttonClasses({})}>
                  <Icon name="eye" size={16} />
                  Preview PDF
                </a>
              )}
              {useThis}
              {menu}
            </>
          )
        }
      />
      {word ? (
        <>
          <WordTemplateCard
            templateId={template.id}
            fileName={metadata?.fileName ?? "Word file"}
            sizeText={formatBytes(metadata?.fileSize ?? 0)}
            fileState={fileState}
            canReplace={canUpdate && template.isActive}
            off={!template.isActive}
            needs={needs}
          />
          <div className="li boxed">
            <span className="a">
              <b>{template.isActive ? WORD_TEMPLATE_EDIT_REFUSAL : WORD_TEMPLATE_OFF}</b>
            </span>
          </div>
          <FieldTypesCard templateId={template.id} specs={fieldSpecs} canEdit={canUpdate} primary />
        </>
      ) : (
        <>
        {older ? <OlderConversionNote way={older.way} close={older.edited && canUpdate ? <CloseOlderConversion templateId={template.id} /> : null} /> : null}
        <TemplateEditor
          template={{
            id: template.id,
            name: template.name,
            description: template.description,
            category: template.category,
            pageSize: template.pageSize,
            contentJson: template.contentJson,
          }}
          partials={partials.map((partial) => ({ name: partial.name, label: partial.displayName ?? partial.name }))}
          specs={fieldSpecs}
          workspaceMargins={await workspaceMargins(ctx)}
          isNew={template.version === 1 && isTiptapNode(template.contentJson) && (template.contentJson.content ?? []).every(isBlankBlock)}
          userId={ctx.userId}
        />
        {hasResolutionSlot(template.contentJson) ? <TemplateResolutionsCard templateId={template.id} start={readResolutionPreset(template.resolutionPreset)} takesSubject={takesSubject(template.contentJson)} canEdit={canUpdate} /> : null}
        <FieldTypesCard key={fieldSpecs.map((spec) => spec.key).join(",")} templateId={template.id} specs={ownSpecs} canEdit={canUpdate} asksYear={asksYear} />
        </>
      )}
    </TemplateVersionProvider>
  );
}
