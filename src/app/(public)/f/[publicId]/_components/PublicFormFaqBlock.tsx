// One imported FAQ block: each question opens to its answer. Plain details elements, so it works with script off; the
// search box and Expand/Collapse buttons (PublicFormFaqTools) appear only once script has run. The title, questions and
// answers arrive already sanitised from readFaqBlock, so this component draws them as they are.
import type { FaqBlock } from "@/server/forms/public/read-faq-block";
import { PublicFormFaqTools } from "./PublicFormFaqTools";

export interface PublicFormFaqBlockProps {
  faq: FaqBlock;
  /** Names this block's list of questions, for the tools to find it. */
  id?: string;
}

export function PublicFormFaqBlock({ faq, id = "faq" }: PublicFormFaqBlockProps) {
  const listId = id + "-list";
  const list = (
    <div id={listId} className="pub-faq-list">
      {faq.items.map((item, i) => {
        const open = faq.open === "all" || (faq.open === "first" && i === 0);
        return (
          <details key={i} open={open} data-faq-text={item.searchText} data-open-default={open ? "true" : "false"}>
            <summary dangerouslySetInnerHTML={{ __html: item.header }} />
            <div className="foot-note pub-rich" dangerouslySetInnerHTML={{ __html: item.bodyHtml }} />
          </details>
        );
      })}
    </div>
  );
  // A span: the stored title may hold a paragraph or heading, and a div is not valid inside a summary.
  const title = <span className="field pub-label" dangerouslySetInnerHTML={{ __html: faq.title }} />;
  const tools = <PublicFormFaqTools search={faq.search} targetId={listId} />;
  if (faq.toggle) {
    return (
      <details className="pub-faq" open={faq.mainOpen}>
        <summary className="pub-faq-head">{title}</summary>
        {tools}
        {list}
      </details>
    );
  }
  return (
    <div className="pub-faq">
      <div className="pub-faq-head">{title}</div>
      {tools}
      {list}
    </div>
  );
}
