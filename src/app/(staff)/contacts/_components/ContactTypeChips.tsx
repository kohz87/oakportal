import Link from "next/link";
import { cx } from "@/components/ui/cx";
import { contactListHref } from "./contact-list-href";

const OPTIONS = [
  { value: "", label: "All" },
  { value: "INDIVIDUAL", label: "Individual" },
  { value: "CORPORATE", label: "Corporate" },
];

export interface ContactTypeChipsProps {
  search: string;
  contactType?: string;
}

// Type filter as links, so the choice stays in the address bar and works without JavaScript.
export function ContactTypeChips({ search, contactType }: ContactTypeChipsProps) {
  return (
    <div className="chips" role="group" aria-label="Contact type">
      <span className="filtered-by-label">Type</span>
      {OPTIONS.map((option) => {
        const on = (option.value || undefined) === contactType;
        return (
          <Link
            key={option.label}
            href={contactListHref({ search, type: option.value })}
            className={cx("chip", on && "on")}
            aria-current={on ? "true" : undefined}
          >
            {option.label}
          </Link>
        );
      })}
    </div>
  );
}
