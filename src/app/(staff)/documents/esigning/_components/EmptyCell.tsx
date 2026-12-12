// A list cell with nothing to say. The class lets the card layouts leave the cell out.
export function EmptyCell({ title }: { title?: string }) {
  return (
    <span className="esg-none" title={title}>
      -{title ? <span className="sr-only"> {title}</span> : null}
    </span>
  );
}
