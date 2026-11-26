import { Pill } from "@/components/ui";
import { StartHereScoreBox } from "@/components/score/home/StartHereScoreBox";
import type { HomeItem } from "@/server/home/home-item";
import type { StartHereScore } from "@/server/home/load-start-here-score";
import { HomeScoreTag } from "./HomeScoreTag";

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
          <Pill tone="green">No late filings</Pill>
          <h2 className="home-hero-title">No filings are late</h2>
          <p className="home-hero-context">Anything stuck or due soon is in the cards below.</p>
        </div>
      </section>
    );
  }
  return (
    <section className="hero-card" aria-label="Start here">
      <div className="home-hero-main">
        <div className="home-hero-pills">
          <Pill tone={item.tone}>{item.pill ?? "Start here"}</Pill>
          {item.scoreDrafted && connected ? <HomeScoreTag /> : null}
        </div>
        <h2 className="home-hero-title">{item.title}</h2>
        <p className="home-hero-context">{item.context}</p>
      </div>
      <div className="home-hero-action">
        <StartHereScoreBox
          item={item}
          score={score ?? { state: "manual", itemKey: item.id, target: null, draft: null }}
          connected={connected}
        />
      </div>
    </section>
  );
}
