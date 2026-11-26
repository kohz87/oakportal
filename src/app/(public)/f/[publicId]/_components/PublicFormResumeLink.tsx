import { DRAFT_TTL_DAYS } from "@/server/forms/draft-expiry";

export interface PublicFormResumeLinkProps {
  url: string;
}

// The link to come back to a saved draft. It is shown on the page straight after saving; the token is not shown again.
export function PublicFormResumeLink({ url }: PublicFormResumeLinkProps) {
  return (
    <section className="card" style={{ padding: 14, gap: 8 }}>
      <b>Your link to come back</b>
      <span className="mono" style={{ fontSize: 13, overflowWrap: "anywhere" }}>{url}</span>
      <p className="foot-note">Keep this link private. It keeps your saved answers for {DRAFT_TTL_DAYS} days.</p>
    </section>
  );
}
