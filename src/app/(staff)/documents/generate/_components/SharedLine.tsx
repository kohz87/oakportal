import { countNoun } from "@/lib/labels/count-noun";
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

// The one quiet line under a box or a switch that several documents or companies share: which ones follow, and the way to answer for this document alone and back.
export function SharedLine({ others, companies = 1, own, label, onOwn }: SharedLineProps) {
  if (!own && others.length === 0 && companies < 2) return null;
  const where = [companies > 1 ? "For all " + companies + " companies" : "", others.length > 0 ? (companies > 1 ? "also in " : "Also in ") + (others.length > 2 ? countNoun(others.length, "other document") : joinNames([...others])) : ""].filter(Boolean).join(", ");
  return (
    <p className="foot-note live-links live-shared">
      <span title={own ? undefined : others.length > 2 ? where + ": " + joinNames([...others]) : where}>{own ? "Only in this document" : where}</span>
      <button type="button" className="live-link" aria-label={(own ? "Same as the others: " : "Only here: ") + label} onClick={() => onOwn(!own)}>
        {own ? "Same as the others" : "Only here"}
      </button>
    </p>
  );
}
