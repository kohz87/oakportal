import type { DocumentState } from "../_lib/document-state";

// How a document stands, in its colour with its word: orange is to fill in, green is filled, grey is only not looked at or not known.
export function StateMark({ state: { kind, word } }: { state: DocumentState }) {
  return (
    <span className={"ov-state is-" + (kind === "stopped" || kind === "lost" || kind === "failed" || kind === "todo" || kind === "changed" ? "todo" : kind === "done" ? "done" : "none")}>
      {kind === "done" ? "✓ " : ""}
      {word}
    </span>
  );
}
