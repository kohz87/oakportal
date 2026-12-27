import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, Icon, PageHead } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonClasses";
import { formatBytes } from "@/lib/backup/format-bytes";
import { hasPermission } from "@/lib/permissions/has-permission";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { readOakDocMetadata } from "@/lib/templates/oak-doc/read-oak-doc-metadata";
import { sanitizeTemplateHtml } from "@/lib/templates/sanitize-template-html";
import { WORD_TEMPLATE_EDIT_REFUSAL, WORD_TEMPLATE_LABEL, WORD_TEMPLATE_OFF } from "@/lib/templates/word-template-notes";
import { hasResolutionSlot } from "@/lib/templates/resolutions/has-resolution-slot";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import { listSections } from "@/lib/templates/sections/list-sections";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { getTemplate } from "@/server/templates/get-template";
import { loadRunningLetterhead } from "@/server/generation/load-running-letterhead";
import { checkWordTemplateNeeds } from "@/server/templates/check-word-template-needs";
import { getConversion } from "@/server/templates/convert-word/get-conversion";
import { readOlderConversion } from "@/server/templates/convert-word/read-older-conversion";
import { decidePreviewSections } from "@/server/templates/decide-preview-sections";
import { findWordTemplateStates } from "@/server/templates/find-word-template-states";
import { listLibrarySections } from "@/server/templates/library/list-library-sections";
import { loadPartialMap } from "@/server/templates/load-partial-map";
import { loadTemplateFieldSpecs } from "@/server/templates/load-template-field-specs";
import { printsDirectorsFees } from "@/server/templates/prints-directors-fees";
import { findTemplateSwitch } from "@/server/templates/switch/find-template-switch";
import { templateAsSections } from "@/server/templates/template-as-sections";
import { workspaceMargins } from "@/server/templates/workspace-margins";
import { TemplateMoreMenu } from "../_components/TemplateMoreMenu";
import { TemplateSwitchButton } from "../_components/TemplateSwitchButton";
import { CloseOlderConversion } from "./_components/CloseOlderConversion";
import { FieldTypesCard } from "./_components/FieldTypesCard";
import { KeptTemplateText } from "./_components/KeptTemplateText";
import { OlderConversionNote } from "./_components/OlderConversionNote";
import { PreviewWithSections } from "./_components/PreviewWithSections";
import { TemplateEditor } from "./_components/TemplateEditor";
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
  const canUpdate = ctx.actor !== "agent" && (await hasPermission(ctx, "templates", "update"));
  const canCreate = ctx.actor !== "agent" && (await hasPermission(ctx, "templates", "create"));
  const canDelete = ctx.actor !== "agent" && (await hasPermission(ctx, "templates", "delete"));
  const switchKind = canUpdate ? (await findTemplateSwitch(ctx, template.id)).kind : undefined;
  // Taking the place of the Word template, or of another version of it, is what a version made from one is waiting for, so it is a button; the rest is in the menu.
  const useThis = switchKind === "use" || switchKind === "replace" ? <TemplateSwitchButton templateId={template.id} kind={switchKind} /> : null;
  // On the page of a list of sections the menu is the editor's, which adds Details and Field types.
  const menu = canCreate || switchKind || canDelete ? <TemplateMoreMenu templateId={template.id} name={template.name} canDuplicate={canCreate} switchKind={useThis ? undefined : switchKind} canDelete={canDelete} afterBin="/setup/templates" /> : null;
  const fieldSpecs = await loadTemplateFieldSpecs(ctx, template);
  const history = <ButtonLink href={"/setup/templates/" + template.id + "/history"}>History</ButtonLink>;
  const conversion = word ? null : await getConversion(ctx, template.id);
  const fieldTypes = (primary: boolean, specs: FieldSpec[], asksYear?: boolean) => <FieldTypesCard key={specs.map((spec) => spec.key).join(",")} templateId={template.id} specs={specs} canEdit={canUpdate} primary={primary} asksYear={asksYear} />;
  if (word) {
    const metadata = readOakDocMetadata(template.contentJson);
    const fileState = (await findWordTemplateStates(ctx, [template.id])).get(template.id)?.fileState ?? "missing";
    return (
      <TemplateVersionProvider version={template.version}>
        <PageHead
          back="/setup/templates"
          breadcrumb={<Link href="/setup/templates">Document templates</Link>}
          title={template.name}
          subtitle={(template.isActive ? "" : "Turned off, so it can't be picked for new documents. ") + WORD_TEMPLATE_LABEL + "."}
          actions={
            <>
              {history}
              <ButtonLink href={"/setup/templates/" + template.id + "/convert"}>Make an Oakportal version</ButtonLink>
              {menu}
            </>
          }
        />
        <WordTemplateCard
          templateId={template.id}
          fileName={metadata?.fileName ?? "Word file"}
          sizeText={formatBytes(metadata?.fileSize ?? 0)}
          fileState={fileState}
          canReplace={canUpdate && template.isActive}
          off={!template.isActive}
          needs={await checkWordTemplateNeeds(template.contentJson)}
        />
        <div className="li boxed">
          <span className="a">
            <b>{template.isActive ? WORD_TEMPLATE_EDIT_REFUSAL : WORD_TEMPLATE_OFF}</b>
          </span>
        </div>
        {fieldTypes(true, fieldSpecs)}
      </TemplateVersionProvider>
    );
  }
  const { doc, notes, kept } = await templateAsSections(ctx, template);
  const previewHref = "/setup/templates/" + template.id + "/preview";
  // A plain link on purpose: the preview builds a PDF in Chromium, so it must never be prefetched.
  const preview = (
    <a href={previewHref} target="_blank" rel="noopener" className={buttonClasses({})}>
      <Icon name="eye" size={16} />
      Preview PDF
    </a>
  );
  if (kept !== null) {
    return (
      <TemplateVersionProvider version={template.version}>
        <PageHead
          back="/setup/templates"
          breadcrumb={<Link href="/setup/templates">Document templates</Link>}
          title={template.name}
          subtitle={template.isActive ? undefined : "Turned off, so it can't be picked for new documents."}
          actions={
            <>
              {history}
              {preview}
              {menu}
            </>
          }
        />
        <KeptTemplateText html={sanitizeTemplateHtml(kept)} />
        {fieldTypes(false, fieldSpecs)}
      </TemplateVersionProvider>
    );
  }
  const sections = listSections(doc).map((section) => section.attrs);
  const mayReadLibrary = await hasPermission(ctx, "partials", "read");
  const [library, words, margins, letterhead, decisions, asksYear, older] = await Promise.all([
    mayReadLibrary ? listLibrarySections(ctx) : [],
    loadPartialMap(ctx, templatePartialKeys(doc)),
    workspaceMargins(ctx),
    loadRunningLetterhead(ctx),
    sections.length > 0 ? decidePreviewSections(ctx, sections) : [],
    printsDirectorsFees(ctx, template),
    conversion ? readOlderConversion(ctx, template.id, conversion) : null,
  ]);
  return (
    <TemplateVersionProvider version={template.version}>
      <TemplateEditor
        template={{ id: template.id, name: template.name, description: template.description, category: template.category, pageSize: template.pageSize, isActive: template.isActive }}
        doc={doc}
        turned={canUpdate && doc !== template.contentJson && sections.length > 0}
        notes={notes}
        library={library}
        words={Object.fromEntries(words)}
        specs={fieldSpecs}
        workspaceMargins={margins}
        letterhead={letterhead}
        can={{ update: canUpdate, duplicate: canCreate, delete: canDelete, share: canUpdate && (await hasPermission(ctx, "partials", "create")) }}
        switchKind={useThis ? undefined : switchKind}
        note={older ? <OlderConversionNote way={older.way} close={older.edited && canUpdate ? <CloseOlderConversion templateId={template.id} /> : null} /> : null}
        // The place for resolutions typed when a document is made is no question.
        fieldTypes={fieldTypes(false, hasResolutionSlot(template.contentJson) ? fieldSpecs.filter((spec) => spec.key !== RESOLUTIONS_TEXT_KEY) : fieldSpecs, asksYear)}
        actions={
          <>
            {history}
            {conversion ? <ButtonLink href={"/setup/templates/" + template.id + "/convert"}>Conversion report</ButtonLink> : null}
            {sections.length > 0 ? (
              <PreviewWithSections href={previewHref} sections={sections} decisions={decisions} names={Object.fromEntries(fieldSpecs.map(({ key, label }) => [key, label]))} />
            ) : (
              preview
            )}
            {useThis}
          </>
        }
      />
    </TemplateVersionProvider>
  );
}
