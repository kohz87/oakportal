import Link from "next/link";

// Live or Archived pipelines. Links, so the choice lives in the URL.
export function PipelinesViewSwitch({ archived }: { archived: boolean }) {
  return (
    <nav className="seg" aria-label="Pipelines shown">
      <Link href="/pipelines" className={archived ? undefined : "on"} aria-current={archived ? undefined : "page"}>
        Live
      </Link>
      <Link href="/pipelines?show=archived" className={archived ? "on" : undefined} aria-current={archived ? "page" : undefined}>
        Archived
      </Link>
    </nav>
  );
}
