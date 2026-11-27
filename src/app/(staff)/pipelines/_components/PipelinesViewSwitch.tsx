import Link from "next/link";

// The way to the archived pipelines and back: one quiet link under the cards, so the page keeps the mockup's look.
export function PipelinesViewSwitch({ archived }: { archived: boolean }) {
  return (
    <p className="foot-note">
      {archived ? (
        <Link href="/pipelines">Back to live pipelines</Link>
      ) : (
        <>
          Retired pipelines are kept for tasks already on them. <Link href="/pipelines?show=archived">Show archived pipelines</Link>
        </>
      )}
    </p>
  );
}
