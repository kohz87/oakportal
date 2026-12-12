"use client";

// The lines for the files that could not be added in the last upload, one per file, each with its reason.
export function UploadFailures({ lines }: { lines: readonly string[] }) {
  if (lines.length === 0) return null;
  return (
    <div role="alert">
      {lines.map((line, index) => (
        <p key={index} className="form-error">
          {line}
        </p>
      ))}
    </div>
  );
}
