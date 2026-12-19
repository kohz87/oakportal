import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, Card, ListRow, PageHead, Pill } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { getForm } from "@/server/forms/get-form";
import { listDrafts } from "@/server/forms/list-drafts";
import { listSubmissions } from "@/server/forms/list-submissions";
import { buildFormPublicUrl } from "@/server/forms/build-form-public-url";
import { findConnectorInUse } from "@/server/connectors/find-connector-in-use";
import { parseFormSettings } from "@/server/forms/public/form-settings";
import { CopyLinkButton } from "../_components/CopyLinkButton";
import { completionPercent } from "@/server/forms/completion-percent";
import { FormOverviewStats } from "./_components/FormOverviewStats";
import { FormPublicLinkCard } from "./_components/FormPublicLinkCard";
import { FormResponsesTable } from "./_components/FormResponsesTable";
import { FormDraftsTable } from "./_components/FormDraftsTable";
import { FormSettingsSection } from "./_components/FormSettingsSection";
import { withDraftTimes } from "./_lib/with-draft-times";
import { withSubmissionTimes } from "./_lib/with-submission-times";
import { FormTabNav } from "../_components/FormTabNav";
import { FORM_STATUS_LABEL } from "../_lib/form-status-tone";
import { readTab } from "../_lib/read-tab";
import { formatUpdatedAgo } from "../_lib/format-updated-ago";
import { fieldCountText } from "../_lib/field-count-text";

export const metadata: Metadata = { title: "Form · Oakportal" };

const TABS = ["overview", "responses", "drafts", "settings"] as const;

// One form: overview numbers and latest responses, the full responses and saved drafts, and the settings.
export default async function Page(props: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await props.params;
  const params = await props.searchParams;
  const ctx = await requireCtx();
  let form;
  try {
    form = await getForm(ctx, id);
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  const tab = readTab(params.tab, TABS);
  const [submissions, draftRows] = await Promise.all([
    listSubmissions(ctx, { formId: id, filter: "all" }),
    listDrafts(ctx, id),
  ]);
  const responses = withSubmissionTimes(submissions);
  const drafts = withDraftTimes(draftRows);
  const url = buildFormPublicUrl(form.publicId);
  const published = form.status === "PUBLISHED";
  const settings = parseFormSettings(form.settings);
  const aiInUse = await findConnectorInUse(ctx, "AI");
  const hasAiConnector = aiInUse.connector !== null;
  const tabs = TABS.map((value) => ({
    value,
    label: value === "overview" ? "Overview" : value === "responses" ? "Responses " + form.submissionsCount : value === "drafts" ? "Saved drafts " + drafts.length : "Settings",
    href: "/documents/forms/" + id + "?tab=" + value,
  }));
  return (
    <>
      <PageHead
        breadcrumb={
          <>
            <Link href="/documents/forms">Forms</Link> / {form.title}
          </>
        }
        title={form.title}
        subtitle={fieldCountText(form.fields.length) + " · updated " + formatUpdatedAgo(form.updatedAt) + " · " + FORM_STATUS_LABEL[form.status]}
        actions={
          <>
            {published ? <CopyLinkButton url={url} /> : null}
            <ButtonLink href={"/documents/forms/" + id + "/builder"} icon="pen" variant="primary">Edit form</ButtonLink>
          </>
        }
      />
      <FormTabNav items={tabs} active={tab} />
      {tab === "overview" ? (
        <>
          <FormOverviewStats responses={form.submissionsCount} completion={completionPercent(form.submissionsCount, drafts.length, form.viewsCount)} drafts={drafts.length} views={form.viewsCount} formId={id} />
          <div className="row">
            <Card title="Latest responses" actions={<Link href={"/documents/forms/" + id + "?tab=responses"}>All responses</Link>} className="grow">
              <FormResponsesTable formId={id} rows={responses.slice(0, 8)} hasAiConnector={hasAiConnector} />
            </Card>
            <div className="side-col">
              <FormPublicLinkCard formId={id} url={url} published={published} />
              <Card title="Where answers go">
                <div className="list">
                  <ListRow title="Intake inbox" subtitle="Each response is checked there before it changes a record" href="/documents/intake" right={<Pill tone="violet">On</Pill>} />
                  <ListRow title="AI check of answers" subtitle={hasAiConnector ? "Not available for forms yet" : aiInUse.needsDefault ? "Needs a default AI connector in Setup" : "Needs an AI connector in Setup"} right={<Pill tone="grey">Off</Pill>} />
                </div>
              </Card>
            </div>
          </div>
        </>
      ) : null}
      {tab === "responses" ? (
        <section className="card">
          <FormResponsesTable formId={id} rows={responses} hasAiConnector={hasAiConnector} />
          <p className="foot-note">{"Showing " + responses.length + " of " + form.submissionsCount + (form.submissionsCount === 1 ? " response" : " responses")}</p>
        </section>
      ) : null}
      {tab === "drafts" ? (
        <section className="card">
          <p className="foot-note">People who saved part of the form. Their link keeps their answers for 30 days.</p>
          <FormDraftsTable formId={id} rows={drafts} />
        </section>
      ) : null}
      {tab === "settings" ? (
        <FormSettingsSection
          formId={id}
          title={form.title}
          description={form.description ?? ""}
          tags={form.tags}
          status={form.status}
          link={url.replace(/^https?:\/\//, "")}
          saveAndContinue={settings.saveAndContinue}
        />
      ) : null}
    </>
  );
}
