import type { SystemNotice } from "@/server/home/build-system-notices";

// The mail and scheduler notices for an Admin, as a card on Home and on Setup pages. Nothing when there are none.
export function SystemNoticeStrip({ notices }: { notices: SystemNotice[] }) {
  if (notices.length === 0) return null;
  return (
    <section className="card home-score-strip" aria-label="Mail, scheduler and jobs">
      {notices.map((notice) => (
        <div className="home-score-head" key={notice.id}>
          <span className="smk off home-strip-mark">!</span>
          <div>
            <b>{notice.title}</b>
            <span>{notice.text}</span>
          </div>
        </div>
      ))}
    </section>
  );
}
