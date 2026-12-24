import Link from "next/link";
import { CompanyMark, Icon, Pill } from "@/components/ui";
import { StartHereScoreBox } from "@/components/score/home/StartHereScoreBox";
import type { HomeItem } from "@/server/home/home-item";
import type { StartHereScore } from "@/server/home/load-start-here-score";
import { HomeItemScoreTag } from "./HomeItemScoreTag";
import { splitHeroTitle } from "./split-hero-title";

export interface StartHereCardProps {
  item: HomeItem | null;
  score: StartHereScore | null;
  connected: boolean;
}

// The hero: the single most urgent item with its Score box, or a plain line when nothing is urgent.
export function StartHereCard({ item, score, connected }: StartHereCardProps) {
  if (item === null) {
    return (
      <section className="hero-card home-hero-plain" aria-label="Start here">
        <div>
          <div className="home-hero-pillrow">
            <Pill tone="green">No late filings</Pill>
          </div>
          <h2 className="home-hero-title home-hero-title-plain">No filings are late for your clients</h2>
          <p className="home-hero-context">Anything stuck or due soon is in the cards below.</p>
        </div>
      </section>
    );
  }
  const { name, detail } = splitHeroTitle(item);
  return (
    <section className="hero-card" aria-label="Start here">
      <div className="home-hero-main">
        <div className="home-hero-pills">
          <Pill tone={item.tone}>{item.pill ?? "Start here"}</Pill>
          <span className="home-hero-meta">{item.context}</span>
          <HomeItemScoreTag item={item} connected={connected} />
        </div>
        <div className="home-hero-name">
          {item.companyId ? (
            <CompanyMark id={item.companyId} name={item.companyName ?? name} className="home-hero-mark" />
          ) : (
            <span className="cmk home-hero-mark home-mark-none" aria-hidden="true">
              <Icon name="alert" size={22} />
            </span>
          )}
          <div className="home-hero-text">
            {item.companyId ? (
              <Link href={"/companies/" + item.companyId} className="home-hero-link">
                {name}
              </Link>
            ) : (
              <h2 className="home-hero-title">{name}</h2>
            )}
            {detail ? <div className="home-hero-detail">{detail}</div> : null}
          </div>
        </div>
      </div>
      <div className="home-hero-action">
        <StartHereScoreBox
          item={item}
          score={score ?? { state: "manual", itemKey: item.id, target: null, draft: null }}
        />
      </div>
    </section>
  );
}
