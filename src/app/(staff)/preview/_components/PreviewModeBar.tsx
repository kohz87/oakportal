import type { PreviewView } from "../_lib/read-preview-view";

export interface PreviewModeBarProps {
  formId: string;
  view: PreviewView;
  /** The Back address already checked by safeBackHref; kept on both links. Empty leaves it out. */
  back: string;
}

const VIEWS: readonly { value: PreviewView; label: string }[] = [
  { value: "computer", label: "Computer" },
  { value: "phone", label: "Phone" },
];

// Switches the preview between the computer and phone widths. Both are plain links, so the page reloads with the new view.
export function PreviewModeBar({ formId, view, back }: PreviewModeBarProps) {
  const hrefFor = (value: PreviewView) => {
    const query = "view=" + value + (back ? "&back=" + encodeURIComponent(back) : "");
    return "/preview/form/" + encodeURIComponent(formId) + "?" + query;
  };
  return (
    <nav className="seg" aria-label="Preview size">
      {VIEWS.map((item) => {
        const current = item.value === view;
        return (
          <a key={item.value} href={hrefFor(item.value)} className={current ? "on" : undefined} aria-current={current ? "page" : undefined}>
            {item.label}
          </a>
        );
      })}
    </nav>
  );
}
