// Shown while the pipelines list loads, so the page is never blank.
export default function Loading() {
  return (
    <section className="card" role="status" aria-live="polite">
      <p className="foot-note">Loading pipelines…</p>
    </section>
  );
}
