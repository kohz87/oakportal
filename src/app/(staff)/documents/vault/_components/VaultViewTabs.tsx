import Link from "next/link";
import { cx } from "@/components/ui/cx";
import { buildVaultHref } from "../_lib/vault-href";
import type { VaultListParams } from "../_lib/read-vault-list-params";

export interface VaultViewTabsProps {
  params: VaultListParams;
}

// The three views of the vault: the processing queue, client folders, and search inside documents. Each view starts with an empty search box.
export function VaultViewTabs({ params }: VaultViewTabsProps) {
  const views = [
    { value: "queue", label: "Processing queue" },
    { value: "folders", label: "Client folders" },
    { value: "search", label: "Search inside" },
  ] as const;
  return (
    <nav className="seg" aria-label="Vault views">
      {views.map((view) => {
        const on = params.view === view.value;
        return (
          <Link
            key={view.value}
            href={buildVaultHref(params, { view: view.value, folder: "", q: "", sort: undefined })}
            className={cx(on && "on")}
            aria-current={on ? "page" : undefined}
          >
            {view.label}
          </Link>
        );
      })}
    </nav>
  );
}
