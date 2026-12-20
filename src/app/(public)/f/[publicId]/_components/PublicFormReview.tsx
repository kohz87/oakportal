import type { ReviewSection } from "../_lib/build-review-sections";

export interface PublicFormReviewProps {
  title: string;
  intro: string | null;
  sections: ReviewSection[];
  /** The Back and Submit buttons are in PublicFormActions; the view passes the same props to both. */
  backHref?: string | null;
}

// The review step: every page's answers with an Edit link back to that page. Plain markup, so it works without script.
export function PublicFormReview({ title, intro, sections }: PublicFormReviewProps) {
  return (
    <section className="pub-review" aria-labelledby="pub-review-title">
      <h2 id="pub-review-title">{title}</h2>
      {intro ? <p className="pub-review-intro">{intro}</p> : null}
      {sections.map((section, index) => (
        <section key={index} className="pub-review-card" aria-label={section.title}>
          <div className="pub-review-head">
            <h3>{section.title}</h3>
            <a className="btn" href={section.href} aria-label={"Edit " + section.title}>
              Edit
            </a>
          </div>
          <dl>
            {section.entries.map((entry) => (
              <div key={entry.key} className="pub-review-row">
                <dt>{entry.label}</dt>
                <dd className={entry.blank ? "pub-muted" : undefined}>{entry.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      <p className="pub-review-note">Check your answers. Use Edit to change anything before you submit.</p>
    </section>
  );
}
