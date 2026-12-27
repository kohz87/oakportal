// Said when the browser kept the tab of a PDF from opening (use-pdf-tab.ts): a press on a link always opens one.
export function PdfReadyLink({ url, onOpen }: { url: string; onOpen: () => void }) {
  return (
    <span role="status" className="foot-note">
      The PDF is ready.{" "}
      <a href={url} target="_blank" rel="noopener" onClick={onOpen}>
        Open it
      </a>
    </span>
  );
}
