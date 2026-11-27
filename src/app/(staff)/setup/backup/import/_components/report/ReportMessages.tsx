// Blockers stop the import. Warnings are shown for information.
export function ReportMessages({ blockers, warnings }: { blockers: readonly string[]; warnings: readonly string[] }) {
  if (blockers.length === 0 && warnings.length === 0) return null;
  return (
    <div className="stack">
      {blockers.map((text, index) => (
        <p key={"b" + index} role="alert" className="notice">{text}</p>
      ))}
      {warnings.map((text, index) => (
        <p key={"w" + index} className="s">{text}</p>
      ))}
    </div>
  );
}
