// Shown while the automations list loads, so the page is never blank.
export default function Loading() {
  return (
    <section className="card" role="status" aria-live="polite">
      <p className="foot-note">Loading automations…</p>
    </section>
  );
}
