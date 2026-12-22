import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, Card, ListRow, PageHead, Pager, Pill, withSort } from "@/components/ui";
import { hasPermission } from "@/lib/permissions/has-permission";
import { parseResponseFilter } from "@/server/forms/responses/parse-response-filter";
import { requireCtx } from "@/lib/auth/require-ctx";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { readSort } from "@/lib/sort/read-sort";
import { sortRows } from "@/lib/sort/sort-rows";
import { readPage } from "@/lib/url/read-page";
import { NotFoundError } from "@/lib/errors";
import { getForm } from "@/server/forms/get-form";
import { listDrafts } from "@/server/forms/list-drafts";
import { listSubmissions } from "@/server/forms/list-submissions";
import { buildFormPublicUrl } from "@/server/forms/build-form-public-url";
import { findConnectorInUse } from "@/server/connectors/find-connector-in-use";
import { draftLifetimeDays } from "@/server/forms/draft-lifetime-days";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";
import { listAutomations } from "@/server/automations/list-automations";
import { isAiReviewOn } from "@/server/automations/is-ai-review-on";
import { FormAutomationsCard } from "./_components/FormAutomationsCard";
import { CopyLinkButton } from "../_components/CopyLinkButton";
import { completionPercent } from "@/server/forms/completion-percent";
import { FormOverviewStats } from "./_components/FormOverviewStats";
import { FormPublicLinkCard } from "./_components/FormPublicLinkCard";
import { FormResponsesTable } from "./_components/FormResponsesTable";
import { FormDraftsTable } from "./_components/FormDraftsTable";
import { FormSettingsSection } from "./_components/FormSettingsSection";
import { FormSettingsCards } from "./_components/settings/FormSettingsCards";
import { RespondentSettingsCard } from "./_components/settings/RespondentSettingsCard";
import { respondentNameQuestions } from "./_lib/respondent-name-questions";
import { readRespondentSettings } from "@/lib/forms/settings/read-respondent-settings";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { buildSettingsTabProps } from "./_lib/build-settings-tab-props";
import { buildResponsesHref } from "./_lib/build-responses-href";
import { ResponsesToolbar } from "./_components/ResponsesToolbar";
import { DRAFT_SORT_KEYS, draftSortValue } from "./_lib/draft-sort-value";
import { withDraftTimes } from "./_lib/with-draft-times";
import { withSubmissionTimes } from "./_lib/with-submission-times";
import { FormTabNav } from "../_components/FormTabNav";
import { FORM_STATUS_LABEL } from "../_lib/form-status-tone";
import { readTab } from "../_lib/read-tab";
import { formatUpdatedAgo } from "../_lib/format-updated-ago";
import { fieldCountText } from "../_lib/field-count-text";

export const metadata: Metadata = { title: "Form · Oakportal" };

const TABS = ["overview", "responses", "drafts", "settings"] as const;
const DRAFT_PAGE_SIZE = 50;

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
  const parsed = parseResponseFilter(params);
  // Only the tab that is open loads responses: the overview its 8 latest, the Responses tab one filtered page.
  const [submissions, draftRows] = await Promise.all([
    tab === "overview"
      ? listSubmissions(ctx, { formId: id, pageSize: 8 })
      : tab === "responses"
        ? listSubmissions(ctx, { formId: id, ...parsed.filter, page: parsed.page, pageSize: parsed.pageSize })
        : null,
    listDrafts(ctx, id),
  ]);
  const responses = withSubmissionTimes(submissions?.rows ?? []);
  const [canUpdate, canDelete] =
    tab === "responses" ? await Promise.all([hasPermission(ctx, "forms", "update"), hasPermission(ctx, "forms", "delete")]) : [false, false];
  const responsesHref = buildResponsesHref(id, parsed.filter, { size: parsed.pageSize });
  const drafts = withDraftTimes(draftRows);
  // Drafts are worked out whole (their progress comes from the answers), so the order is set on all of them and the page is cut after.
  const draftSort = readSort(params, DRAFT_SORT_KEYS);
  const draftPage = readPage(params.page);
  const draftsHref = "/documents/forms/" + id + "?tab=drafts";
  const draftsOnPage = tab === "drafts" ? paginateRows(sortRows(drafts, draftSort, draftSortValue), draftPage, DRAFT_PAGE_SIZE) : [];
  const url = buildFormPublicUrl(form.publicId);
  const published = form.status === "PUBLISHED";
  const settings = readFormSettings(form.settings);
  const draftDays = draftLifetimeDays(form.settings);
  const aiInUse = await findConnectorInUse(ctx, "AI");
  const hasAiConnector = aiInUse.connector !== null;
  const showAutomations = tab === "overview" && (await hasPermission(ctx, "automations", "read"));
  const automations = showAutomations ? await listAutomations(ctx, { formId: id }) : [];
  const canCreateAutomation = showAutomations && (await hasPermission(ctx, "automations", "update"));
  const reviewOn = tab === "overview" && (await isAiReviewOn(ctx, id));
  const canTurnOnAiReview = canCreateAutomation && (await hasPermission(ctx, "automations", "approve"));
  const tabs = TABS.map((value) => ({
    value,
    label: value === "overview" ? "Overview" : value === "responses" ? "Responses " + form.submissionsCount : value === "drafts" ? "Saved drafts " + drafts.length : "Settings",
    href: "/documents/forms/" + id + "?tab=" + value,
  }));
  const respondent = readRespondentSettings(asJsonRecord(form.settings));
  return (
    <>
      <PageHead
        back="/documents/forms"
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
              <FormResponsesTable formId={id} rows={responses} />
            </Card>
            <div className="side-col">
              <FormPublicLinkCard formId={id} url={url} published={published} />
              {showAutomations ? <FormAutomationsCard formId={id} automations={automations} canCreate={canCreateAutomation} canTurnOnAiReview={canTurnOnAiReview} /> : null}
              <Card title="Where answers go">
                <div className="list">
                  <ListRow title="Intake inbox" subtitle="Each response is checked there before it changes a record" href="/documents/intake" right={<Pill tone="violet">On</Pill>} />
                  <ListRow title="AI check of answers" subtitle={reviewOn ? (hasAiConnector ? "An automation reviews each new response" : "An automation is on but cannot run without an AI connector") : hasAiConnector ? "Off until an automation with an AI review is turned on" : aiInUse.needsDefault ? "Needs a default AI connector in Setup" : "Needs an AI connector in Setup"} right={<Pill tone={reviewOn && hasAiConnector ? "violet" : "grey"}>{reviewOn && hasAiConnector ? "On" : "Off"}</Pill>} />
                </div>
              </Card>
            </div>
          </div>
        </>
      ) : null}
      {tab === "responses" ? (
        <section className="card">
          <ResponsesToolbar formId={id} filter={parsed.filter} />
          <FormResponsesTable
            formId={id}
            rows={responses}
            answerColumns={submissions?.answerColumns ?? []}
            columnOrder={settings.responseTable.columnOrder}
            filter={parsed.filter}
            total={submissions?.total ?? 0}
            allCount={form.submissionsCount}
            canDelete={canDelete}
            canUpdate={canUpdate}
          />
          <Pager page={submissions?.page ?? parsed.page} pageSize={parsed.pageSize} total={submissions?.total ?? 0} baseHref={responsesHref} noun={["response", "responses"]} label="Response pages" />
          <p className="foot-note">{"Showing " + responses.length + " of " + (submissions?.total ?? 0) + ((submissions?.total ?? 0) === 1 ? " response" : " responses") + (submissions?.total === form.submissionsCount ? "" : " (" + form.submissionsCount + " in all)")}</p>
        </section>
      ) : null}
      {tab === "drafts" ? (
        <section className="card">
          <p className="foot-note">{"People who saved part of the form. Their link keeps their answers for " + draftDays + (draftDays === 1 ? " day." : " days.")}</p>
          <FormDraftsTable formId={id} rows={draftsOnPage} sort={{ current: draftSort, baseHref: draftsHref, presorted: true }} canExtend={await hasPermission(ctx, "forms", "update")} canDelete={await hasPermission(ctx, "forms", "delete")} />
          <Pager page={draftPage} pageSize={DRAFT_PAGE_SIZE} total={drafts.length} baseHref={withSort(draftsHref, draftSort)} noun={["saved draft", "saved drafts"]} label="Draft pages" />
        </section>
      ) : null}
      {tab === "settings" ? (
        // One list, so the gap between every pair of Settings cards is the same.
        <div className="stack form-gap">
          <FormSettingsSection
            formId={id}
            title={form.title}
            description={form.description ?? ""}
            tags={form.tags}
            status={form.status}
            link={url.replace(/^https?:\/\//, "")}
            saveAndContinue={settings.saveAndContinue}
            draftDays={draftDays}
          />
          <FormSettingsCards {...buildSettingsTabProps(form)} />
          <RespondentSettingsCard formId={id} questions={respondentNameQuestions(form.fields)} chosen={respondent.nameFieldKeys} unfinished={respondent.renamingFrom !== undefined} />
        </div>
      ) : null}
    </>
  );
}
