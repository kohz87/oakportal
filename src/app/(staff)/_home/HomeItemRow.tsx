import { ButtonLink, CompanyMark } from "@/components/ui";
import type { HomeItem } from "@/server/home/home-item";
import { HomeScoreTag } from "./HomeScoreTag";

export interface HomeItemRowProps {
  item: HomeItem;
  connected: boolean;
  actionLabel?: string;
}

// One card row: a company mark, the title, the context line with its Score tag, and one action.
export function HomeItemRow({ item, connected, actionLabel = "Open" }: HomeItemRowProps) {
  return (
    <div className="irow">
      {item.companyId ? (
        <CompanyMark id={item.companyId} name={item.companyName ?? item.title} />
      ) : (
        <span className="cmk home-mark-none" aria-hidden="true">
          +
        </span>
      )}
      <div className="tx">
        <b>{item.title}</b>
        <span>
          {item.scoreDrafted && connected ? <HomeScoreTag /> : null}
          <span className="home-row-context">{item.context}</span>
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
