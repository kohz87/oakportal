import { ButtonLink } from "./ButtonLink";

// Small "Edit" button for the last cell of a table row.
export function EditRowLink({ href, label }: { href: string; label: string }) {
  return (
    <ButtonLink href={href} size="sm" icon="pen" aria-label={label} title={label}>
      <span className="lbl">Edit</span>
    </ButtonLink>
  );
}
