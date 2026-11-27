export interface VaultThumbsProps {
  count: number;
  current: number;
  onPick: (page: number) => void;
}

// Page thumbnails. The column stays in place while the page column scrolls (see vault.css).
export function VaultThumbs({ count, current, onPick }: VaultThumbsProps) {
  const numbers = Array.from({ length: count }, (_, index) => index + 1);
  return (
    <div className="vthumbs">
      {numbers.map((n) => (
        <button
          key={n}
          type="button"
          className={"vthumb" + (n === current ? " on" : "")}
          aria-label={"Page " + n} title={"Page " + n}
          aria-current={n === current ? "page" : undefined}
          onClick={() => onPick(n)}
        >
          <span className="vt-p" />
          <span className="vt-p s" />
          <span className="vt-p" />
          <span className="vt-p s" />
          <b>{n}</b>
        </button>
      ))}
    </div>
  );
}
