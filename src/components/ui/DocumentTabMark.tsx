import type { DocumentTab } from "./document-tab-types";
import { Icon } from "./Icon";

// The mark before a document's name: how much is still to do or done, or a check mark. The words are in the name of the tab, so it is not read out.
export function DocumentTabMark({ state, count }: Pick<DocumentTab, "state" | "count">) {
  if (state === "none" && count === undefined) return null;
  return (
    <span className={"doc-tab-mark is-" + state} aria-hidden="true">
      {state === "done" ? "✓" : (count ?? <Icon name="alert" size={15} />)}
    </span>
  );
}
