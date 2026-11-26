import { Button } from "@/components/ui";

export interface VaultViewerNavProps {
  page: number;
  count: number;
  onChange: (page: number) => void;
}

// Previous and Next, with the page position in between.
export function VaultViewerNav({ page, count, onChange }: VaultViewerNavProps) {
  return (
    <div className="vnav">
      <Button size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </Button>
      <span>
        Page <b>{page}</b> of {count}
      </span>
      <Button size="sm" disabled={page >= count} onClick={() => onChange(page + 1)}>
        Next
      </Button>
    </div>
  );
}
