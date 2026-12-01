// Shown while one pipeline loads, so the page is never blank.
export default function Loading() {
  return (
    <section className="card" role="status" aria-live="polite">
      <p className="foot-note">Loading the pipeline…</p>
    </section>
  );
}
