import { ButtonLink } from "@/components/ui";

// The "Score is not connected" variant of the strip, with the way to set it up.
export function HomeScoreOffStrip() {
  return (
    <section className="card home-score-strip" aria-label="Score is not connected">
      <div className="home-score-head">
        <span className="smk off home-strip-mark">S</span>
        <div>
          <b>Score is not connected</b>
          <span>Connect it to have reminders, replies and checks prepared for you to approve.</span>
        </div>
      </div>
      <ButtonLink href="/setup/mcp" size="sm">
        Set up Score
      </ButtonLink>
    </section>
  );
}
