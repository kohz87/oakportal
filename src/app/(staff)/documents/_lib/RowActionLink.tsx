import Link from "next/link";

// The one button at the end of a row of the documents and e-signing lists, when it opens the row: Continue or View.
export function RowActionLink({ href, text, title }: { href: string; text: string; title: string }) {
  return (
    <span className="esg-tip">
      <Link className="btn sm esg-act" href={href} aria-label={text + " " + title}>
        {text}
      </Link>
    </span>
  );
}
