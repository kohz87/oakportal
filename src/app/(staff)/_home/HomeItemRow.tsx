import { ButtonLink, CompanyMark, Icon } from "@/components/ui";
import type { HomeItem } from "@/server/home/home-item";
import { HomeItemScoreTag } from "./HomeItemScoreTag";

export interface HomeItemRowProps {
  item: HomeItem;
  connected: boolean;
  actionLabel?: string;
  // The two lines when they should differ from item.title and item.context (a deadline names the filing first).
  title?: string;
  context?: string;
}

// One card row: a company mark, the title, the context line with its Score tag, and one action.
export function HomeItemRow({ item, connected, actionLabel = "Open", title, context }: HomeItemRowProps) {
  return (
    <div className="irow">
      {item.companyId ? (
        <CompanyMark id={item.companyId} name={item.companyName ?? item.title} />
      ) : (
        <span className={"cmk " + (item.folded ? "home-mark-fold" : "home-mark-none")} aria-hidden="true">
          {item.folded ? "+" : <Icon name="docs" size={18} />}
        </span>
      )}
      <div className="tx">
        <b title={title ?? item.title}>{title ?? item.title}</b>
        <span title={context ?? item.context}>
          <HomeItemScoreTag item={item} connected={connected} />
          <span className="home-row-context">{context ?? item.context}</span>
        </span>
      </div>
      <span className="home-row-action">
        <ButtonLink href={item.href} size="sm">
          {actionLabel}
        </ButtonLink>
      </span>
    </div>
  );
}
