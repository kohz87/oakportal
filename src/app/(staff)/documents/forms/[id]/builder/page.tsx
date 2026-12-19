import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FieldWarning, PageHead, Pill } from "@/components/ui";
import { hasPermission } from "@/lib/permissions/has-permission";
import { findConnectorInUse } from "@/server/connectors/find-connector-in-use";
import { parseFormSettings } from "@/server/forms/public/form-settings";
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
import { BuilderFieldList } from "./_components/BuilderFieldList";
import { BuilderResponsesPanel } from "./_components/BuilderResponsesPanel";
import { AddFieldButton } from "./_components/AddFieldButton";
import { FormBehaviourCard } from "./_components/FormBehaviourCard";
import { formatFormOptionProblems } from "@/server/forms/format-form-option-problems";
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
  const fields = form.fields.map((field) => toEditableField(field, form.fields));
  const presets = (await listOptionPresets(ctx)).map((preset) => ({ id: preset.id, name: preset.name, optionCount: preset.optionCount }));
  const url = buildFormPublicUrl(form.publicId);
  const tabs = [
    { value: "builder", label: "Builder", href: "/documents/forms/" + id + "/builder?tab=builder" },
    { value: "responses", label: "Responses", href: "/documents/forms/" + id + "/builder?tab=responses" },
  ];
  return (
    <>
      <PageHead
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
            {form.status === "PUBLISHED" ? <CopyLinkButton url={url} label="Copy public link" /> : null}
            <FormStatusButton formId={id} status={form.status} />
          </>
        }
      />
      <FormTabNav items={tabs} active={tab} />
      <FieldWarning>{unsupportedConditionsText(fields.filter((field) => field.conditionUnsupported).length)}</FieldWarning>
      {tab === "builder" ? formatFormOptionProblems(form.fields).map((line, index) => <FieldWarning key={index}>{line}</FieldWarning>) : null}
      {tab === "builder" ? (
        <div className="row">
          <section className="card grow">
            <BuilderFieldList formId={id} fields={fields} presets={presets} />
            <AddFieldButton formId={id} />
          </section>
          <aside className="side-col">
            <FormBehaviourCard
              formId={id}
              saveAndContinue={parseFormSettings(form.settings).saveAndContinue}
              canEdit={await hasPermission(ctx, "forms", "update")}
              hasAiConnector={aiInUse.connector !== null}
              aiNeedsDefault={aiInUse.needsDefault}
            />
          </aside>
        </div>
      ) : (
        <BuilderResponsesPanel
          formId={id}
          rows={(await listSubmissions(ctx, { formId: id, filter: "all" })).slice(0, 20)}
          dropoff={await getFormDropoff(ctx, id)}
        />
      )}
    </>
  );
}
