import Link from "next/link";

// The way between live and archived pipelines. While live pipelines are listed, "Show archived pipelines" sits in each
// card's "..." menu, so this line shows only in the archived view and when there are no live pipelines to hold a menu.
export function PipelinesViewSwitch({ archived }: { archived: boolean }) {
  return (
    <p className="foot-note">
      {archived ? <Link href="/pipelines">Back to live pipelines</Link> : <Link href="/pipelines?show=archived">Show archived pipelines</Link>}
    </p>
  );
}
