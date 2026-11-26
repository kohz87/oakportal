import { ButtonLink } from "@/components/ui";

// Shown only while Score is connected: where Score's settings live.
export function HomeScoreStrip() {
  return (
    <section className="card home-score-strip" aria-label="Score">
      <div className="home-score-head">
        <span className="smk">S</span>
        <div>
          <b>Score is connected</b>
          <span>Ask about anything on this page with Ctrl J. Drafts wait for your approval.</span>
        </div>
      </div>
      <ButtonLink href="/setup/mcp" size="sm">
        Score settings
      </ButtonLink>
    </section>
  );
}
