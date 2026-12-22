import { resolvePresetOptions } from "@/server/forms/resolve-preset-options";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, FieldWarning, PageHead, Pill } from "@/components/ui";
import { hasPermission } from "@/lib/permissions/has-permission";
import { findConnectorInUse } from "@/server/connectors/find-connector-in-use";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { getFormDropoff } from "@/server/forms/get-form-dropoff";
import { getForm } from "@/server/forms/get-form";
import { listOptionPresets } from "@/server/forms/list-option-presets";
import { listSubmissions } from "@/server/forms/list-submissions";
import { buildFormPublicUrl } from "@/server/forms/build-form-public-url";
import { CopyLinkButton } from "../../_components/CopyLinkButton";
import { FormStatusButton } from "../_components/FormStatusButton";
import { FormTabNav } from "../../_components/FormTabNav";
import { fieldCountText } from "../../_lib/field-count-text";
import { FORM_STATUS_LABEL, formStatusTone } from "../../_lib/form-status-tone";
import { readTab } from "../../_lib/read-tab";
import { unsupportedConditionsText } from "../../_lib/unsupported-conditions-text";
import { BuilderCanvas } from "./_components/BuilderCanvas";
import { PublishReadinessCard } from "./_components/PublishReadinessCard";
import { BuilderResponsesPanel } from "./_components/BuilderResponsesPanel";
import { AddFieldButton } from "./_components/AddFieldButton";
import { draftLifetimeDays } from "@/server/forms/draft-lifetime-days";
import { AddRepeatSectionButton } from "./_components/AddRepeatSectionButton";
import { listSectionProblems } from "@/server/forms/repeat/list-section-problems";
import { FormBehaviourCard } from "./_components/FormBehaviourCard";
import { formatFormOptionProblems } from "@/server/forms/format-form-option-problems";
import { hasStoredAnswers } from "@/server/forms/has-stored-answers";
import { loadBuilderReadiness } from "./_lib/load-builder-readiness";
import { toEditableField } from "./_lib/to-editable-field";

export const metadata: Metadata = { title: "Form builder · Oakportal" };

const TABS = ["builder", "responses"] as const;

// The builder: questions in order (open, move, remove), the add panel, a preview, the mapping and option lists.
export default async function Page(props: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await props.params;
  const params = await props.searchParams;
  const ctx = await requireCtx();
  const aiInUse = await findConnectorInUse(ctx, "AI");
  let form;
  try {
    form = await getForm(ctx, id);
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  const tab = readTab(params.tab, TABS);
  // A question linked to a list shows the list's choices in its rule box and problem list; the builder keeps the raw link.
  const resolvedFields = await resolvePresetOptions(ctx, form.fields);
  const settings = readFormSettings(form.settings);
  const summaryKeys = new Set(settings.responseTable.summaryFieldKeys);
  const fields = form.fields.map((field, index) => toEditableField(field, form.fields, summaryKeys, resolvedFields[index]));
  const canEdit = await hasPermission(ctx, "forms", "update");
  const presets = (await listOptionPresets(ctx)).map((preset) => ({ id: preset.id, name: preset.name, optionCount: preset.optionCount, builtInKey: preset.builtInKey }));
  const url = buildFormPublicUrl(form.publicId);
  const tabs = [
    { value: "builder", label: "Builder", href: "/documents/forms/" + id + "/builder?tab=builder" },
    { value: "responses", label: "Responses", href: "/documents/forms/" + id + "/builder?tab=responses" },
  ];
  return (
    <>
      <PageHead
        back={"/documents/forms/" + id}
        breadcrumb={<Link href="/documents/forms">Forms</Link>}
        title={form.title}
        subtitle={
          <>
            <Pill tone={formStatusTone(form.status)}>{FORM_STATUS_LABEL[form.status]}</Pill>
            {" · " + fieldCountText(form.fields.length) + " · tags " + (form.tags.join(", ") || "none")}
          </>
        }
        actions={
          <>
            <ButtonLink href={"/preview/form/" + id + "?back=" + encodeURIComponent("/documents/forms/" + id + "/builder")} icon="eye">
              Preview
            </ButtonLink>
            {form.status === "PUBLISHED" ? <CopyLinkButton url={url} label="Copy public link" /> : null}
            <FormStatusButton formId={id} status={form.status} canDelete={await hasPermission(ctx, "forms", "delete")} />
          </>
        }
      />
      <FormTabNav items={tabs} active={tab} />
      <FieldWarning>{unsupportedConditionsText(fields.filter((field) => field.conditionUnsupported).length)}</FieldWarning>
      {tab === "builder" ? listSectionProblems(form.fields).map((problem) => <FieldWarning key={problem.key + problem.text}>{problem.text}</FieldWarning>) : null}
      {tab === "builder" ? formatFormOptionProblems(form.fields).map((line, index) => <FieldWarning key={index}>{line}</FieldWarning>) : null}
      {tab === "builder" ? (
        <div className="row">
          <section className="card grow">
            <BuilderCanvas formId={id} fields={fields} presets={presets} canEdit={canEdit} hasAnswers={await hasStoredAnswers(ctx, id)} />
            <div className="acts">
              <AddFieldButton formId={id} presets={presets} />
              <AddRepeatSectionButton formId={id} />
            </div>
          </section>
          <aside className="side-col">
            <PublishReadinessCard readiness={await loadBuilderReadiness(ctx, id)} status={form.status} />
            <FormBehaviourCard
              formId={id}
              saveAndContinue={settings.saveAndContinue}
              draftDays={draftLifetimeDays(form.settings)}
              canEdit={canEdit}
              hasAiConnector={aiInUse.connector !== null}
              aiNeedsDefault={aiInUse.needsDefault}
            />
          </aside>
        </div>
      ) : (
        <BuilderResponsesPanel
          formId={id}
          rows={(await listSubmissions(ctx, { formId: id, pageSize: 8 })).rows}
          dropoff={await getFormDropoff(ctx, id)}
        />
      )}
    </>
  );
}
