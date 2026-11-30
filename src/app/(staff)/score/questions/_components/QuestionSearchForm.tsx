import { Button, ButtonLink, SearchBox } from "@/components/ui";

// A plain GET form, so the search lives in the URL (the pager and the download links keep it).
export function QuestionSearchForm({ q }: { q: string }) {
  return (
    <form method="get" className="tools qh-search" role="search">
      <SearchBox name="q" placeholder="Search questions and answers" defaultValue={q} maxLength={100} autoComplete="off" />
      <Button type="submit" size="sm">
        Search
      </Button>
      {q ? (
        <ButtonLink href="/score/questions" variant="ghost" size="sm">
          Clear search
        </ButtonLink>
      ) : null}
    </form>
  );
}
