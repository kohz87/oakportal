// Shown while one run loads, so the page is never blank.
export default function Loading() {
  return (
    <section className="card" role="status" aria-live="polite">
      <p className="foot-note">Loading the run…</p>
    </section>
  );
}
