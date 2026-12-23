import { cx } from "@/components/ui/cx";
import { letterVars } from "@/lib/templates/letter/letter-vars";
import type { PageLetter } from "@/lib/templates/letter/page-letter";
import type { DiffRow } from "@/lib/diff/diff-types";

export interface ComparePaperProps {
  rows: readonly DiffRow[];
  /** The font and spacing of the newer version; without it, the default. */
  letter?: PageLetter | null;
}

const NO_WORDS = { rule: "Line across the page", picture: "Picture" } as const;

// The document with its changes marked in place: removed words struck through, added ones highlighted. A block without words (a picture,
// a line, a blank line) is named when it was added or removed, so no change goes unseen.
export function ComparePaper({ rows, letter = null }: ComparePaperProps) {
  return (
    <div className="tpl-paper hist-paper" style={letterVars(letter)}>
      {rows.map((row, index) => {
        const block = row.after ?? row.before;
        if (!block) return null;
        const wordless = block.look === "rule" || block.look === "picture" ? NO_WORDS[block.look] : block.text === "" && row.parts.length === 0 ? (row.kind === "same" ? "" : "Blank line") : null;
        const name = wordless === null ? null : row.kind === "added" ? <ins>{wordless}</ins> : row.kind === "removed" ? <del>{wordless}</del> : wordless;
        return (
          <div key={index} className={cx("hist-block", "hist-" + block.look)}>
            {name !== null ? <span className="hist-wordless">{name}</span> : row.parts.map((part, at) => (part.kind === "added" ? <ins key={at}>{part.text}</ins> : part.kind === "removed" ? <del key={at}>{part.text}</del> : part.text))}
            {row.formatOnly ? <span className="hist-format">Formatting changed</span> : null}
          </div>
        );
      })}
    </div>
  );
}
