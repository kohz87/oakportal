import { ProgressBar } from "@/components/ui";

export interface PublicFormProgressProps {
  position: number;
  total: number;
  title?: string | null;
}

// "Page 2 of 3" with a progress bar and the page's heading. Shown only for a form with more than one page.
export function PublicFormProgress({ position, total, title }: PublicFormProgressProps) {
  if (total <= 1) return null;
  const percent = Math.round((position / total) * 100);
  return (
    <div className="pub-progress">
      <p className="pub-progress-text" role="status">
        {`Page ${position} of ${total}`}
        <span className="pub-progress-percent">{` · ${percent}%`}</span>
      </p>
      <ProgressBar value={percent} label="Form progress" />
      {title ? <h2 className="pub-page-title">{title}</h2> : null}
    </div>
  );
}
