// The small line under an envelope card's title that says what the search matched (the table says it in the name's hover text).
export function EnvelopeMatchLine({ text }: { text: string | null }) {
  if (!text) return null;
  return <div className="esg-muted-small">{text}</div>;
}
