import { SearchBox } from "@/components/ui";

export interface BuilderFieldSearchProps {
  value: string;
  onChange(value: string): void;
  /** Questions that match the search. */
  count: number;
  /** Questions on the form. */
  total: number;
}

// Filters the question list by label, key or type. The count line tells a screen reader how many matches there are.
export function BuilderFieldSearch({ value, onChange, count, total }: BuilderFieldSearchProps) {
  return (
    <div className="frm-search">
      <SearchBox
        placeholder="Search questions"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete="off"
      />
      <p className="foot-note" aria-live="polite">
        {count} of {total} questions
      </p>
    </div>
  );
}
