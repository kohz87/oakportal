import { joinNames } from "@/lib/labels/join-names";

export interface SharedLineProps {
  /** The company's other documents that follow the same answer. */
  others: readonly string[];
  /** How many companies the answer is for, when it is one for all. */
  companies?: number;
  /** The answer holds for this document only. */
  own: boolean;
  /** What it is about, for a screen reader: the buttons of all boxes read alike. */
  label: string;
  onOwn: (own: boolean) => void;
}

// The line under a box that several documents share: which ones follow, and the way to answer for this document alone and back.
export function SharedLine({ others, companies = 1, own, label, onOwn }: SharedLineProps) {
  if (!own && others.length === 0 && companies < 2) return null;
  const where = [others.length > 0 ? "Also in " + joinNames(others.length > 3 ? [...others.slice(0, 2), others.length - 2 + " more"] : [...others]) : "", companies > 1 ? "for all " + companies + " companies" : ""].filter(Boolean).join(", ");
  return (
    <p className="foot-note live-links">
      <span>{own ? "Only in this document" : where[0]!.toUpperCase() + where.slice(1)}</span>
      <button type="button" className="live-link" aria-label={(own ? "Same as the others: " : "Only here: ") + label} onClick={() => onOwn(!own)}>
        {own ? "Same as the others" : "Only here"}
      </button>
    </p>
  );
}
