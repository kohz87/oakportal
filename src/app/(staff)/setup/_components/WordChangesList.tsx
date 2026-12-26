// What prints otherwise than in Word once a section is converted. Nothing when it all comes over as it is.
export function WordChangesList({ changes }: { changes: readonly string[] }) {
  if (changes.length === 0) return null;
  return (
    <div className="stack">
      <p>These look different from the Word file:</p>
      <ul className="tpl-sec-names">
        {changes.map((change) => (
          <li key={change}>{change}</li>
        ))}
      </ul>
    </div>
  );
}
