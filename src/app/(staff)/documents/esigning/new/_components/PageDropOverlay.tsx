"use client";

// The full-page cue while files are dragged over the window: "Drop to upload", or a wait notice while files are being added.
export function PageDropOverlay({ over, busy }: { over: boolean; busy: boolean }) {
  if (!over) return null;
  return (
    <div className="esg-drop-over" role="status">
      {busy ? (
        <b>Wait until the current files are added</b>
      ) : (
        <>
          <b>Drop to upload</b>
          <span>PDF files, up to 25 MB each</span>
        </>
      )}
    </div>
  );
}
