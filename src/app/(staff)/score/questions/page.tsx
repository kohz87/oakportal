import type { Metadata } from "next";
import { ButtonLink, Card, EmptyState, PageHead, Pager } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { ASK_SCORE_EXPORT_LIMIT, ASK_SCORE_HISTORY_PAGE_SIZE } from "@/lib/score/ask-score-history";
import { listAskScoreHistory } from "@/server/score/list-ask-score-history";
import { QuestionHistoryItem } from "./_components/QuestionHistoryItem";
import { QuestionSearchForm } from "./_components/QuestionSearchForm";
import { readQuestionSearch } from "./_lib/read-question-search";

export const metadata: Metadata = { title: "Earlier questions · Oakportal" };

// Every question the signed-in person asked Score, newest first, including those cleared from the window. Only their own.
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { q, page } = readQuestionSearch(await searchParams);
  const ctx = await requireCtx();
  const result = await listAskScoreHistory(ctx, { q, page });
  const query = q ? "?q=" + encodeURIComponent(q) : "";
  return (
    <>
      <PageHead
        title="Earlier questions"
        subtitle="Everything you asked Score, newest first. Only you can see these"
        actions={
          <>
            <ButtonLink href={"/score/questions/export/markdown" + query} icon="upload" size="sm" prefetch={false}>
              Download Markdown
            </ButtonLink>
            <ButtonLink href={"/score/questions/export/csv" + query} icon="upload" size="sm" prefetch={false}>
              Download CSV
            </ButtonLink>
          </>
        }
      />
      {result.total > ASK_SCORE_EXPORT_LIMIT ? (
        <p className="sub" role="note">
          The downloads hold the newest {ASK_SCORE_EXPORT_LIMIT.toLocaleString("en-SG")} of {result.total.toLocaleString("en-SG")} matching
          questions. Search for a narrower set to download the rest.
        </p>
      ) : null}
      <Card title={q ? "Questions matching “" + q + "”" : "Your questions"} subtitle={result.total + (result.total === 1 ? " question" : " questions")}>
        <QuestionSearchForm q={q} />
        {result.rows.length === 0 ? (
          <EmptyState title={q ? "No questions match" : "No questions yet"} description={q ? "Try a different word." : "Questions you ask Score in the Ask Score window show here."} />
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
