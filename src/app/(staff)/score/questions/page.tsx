import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Button, ButtonLink, Card, describeEmpty, EmptyClear, EmptyState, InlineSearch, PageHead, Pager } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { ASSISTANT_HREF } from "@/components/shell/profile-menu-links";
import { ASK_SCORE_EXPORT_LIMIT, ASK_SCORE_HISTORY_PAGE_SIZE } from "@/lib/score/ask-score-history";
import { listAskScoreHistory } from "@/server/score/list-ask-score-history";
import { QuestionHistoryItem } from "./_components/QuestionHistoryItem";
import { readQuestionSearch } from "./_lib/read-question-search";

// The two downloads. A search narrows them, and the label says so.
const EXPORTS = [
  { kind: "markdown", label: (filtered: boolean) => (filtered ? "Download filtered Markdown" : "Download Markdown") },
  { kind: "csv", label: (filtered: boolean) => (filtered ? "Download filtered CSV" : "Download CSV") },
] as const;

export const metadata: Metadata = { title: "Earlier questions · Oakportal" };

// Every question the signed-in person asked Score, newest first, including those cleared from the window. Only their own.
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { q, page } = readQuestionSearch(await searchParams);
  const ctx = await requireCtx();
  const result = await listAskScoreHistory(ctx, { q, page });
  const empty = describeEmpty({ noun: "questions", search: q, firstRun: { title: "No questions yet", hint: "Questions you ask Score in the Ask Score window show here." } });
  const query = q ? "?q=" + encodeURIComponent(q) : "";
  return (
    <>
      <PageHead
        back="/"
        title="Earlier questions"
        subtitle="Everything you asked Score, newest first. Only you can see these"
        actions={
          <>
            {EXPORTS.map(({ kind, label }) =>
              result.total === 0 ? (
                <Button key={kind} icon="download" size="sm" reason="There are no questions to download.">
                  {label(q !== "")}
                </Button>
              ) : (
                <ButtonLink key={kind} href={"/score/questions/export/" + kind + query} icon="download" size="sm" prefetch={false}>
                  {label(q !== "")}
                </ButtonLink>
              ),
            )}
          </>
        }
      />
      <p className="foot-note">
        Conversations you save appear under Profile › <Link href={ASSISTANT_HREF}>Saved conversations</Link>.
      </p>
      {result.total > ASK_SCORE_EXPORT_LIMIT ? (
        <p className="sub" role="note">
          The downloads hold the newest {ASK_SCORE_EXPORT_LIMIT.toLocaleString("en-SG")} of {result.total.toLocaleString("en-SG")} matching
          questions. Search for a narrower set to download the rest.
        </p>
      ) : null}
      <Card title={q ? "Questions matching “" + q + "”" : "Your questions"} subtitle={result.total + (result.total === 1 ? " question" : " questions")}>
        <div className="tools qh-search">
          <Suspense fallback={null}>
            <InlineSearch maxLength={100} placeholder="Search questions and answers" />
          </Suspense>
          <noscript>
            <form method="get" action="/score/questions" role="search" className="tools">
              <input type="search" name="q" className="input" defaultValue={q} maxLength={100} aria-label="Search questions and answers" />
              <Button type="submit">Search</Button>
            </form>
          </noscript>
        </div>
        {result.rows.length === 0 ? (
          <EmptyState title={empty.title} description={empty.hint} action={<EmptyClear empty={empty} href="/score/questions" />} />
        ) : (
          <ul className="qh-list">
            {result.rows.map((row) => (
              <QuestionHistoryItem key={row.id} row={row} />
            ))}
          </ul>
        )}
        <Pager page={result.page} pageSize={ASK_SCORE_HISTORY_PAGE_SIZE} total={result.total} baseHref={"/score/questions" + query} noun={["question", "questions"]} label="Question pages" />
      </Card>
    </>
  );
}
