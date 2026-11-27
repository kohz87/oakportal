import Link from "next/link";
import { Icon } from "@/components/ui";
import type { ClientLinkItem } from "../_lib/load-client-link-items";

// One thing the client has to do: icon tile, what it is, and a full-width button (primary for signing).
export function ClientLinkCard({ item }: { item: ClientLinkItem }) {
  return (
    <section className="card cl-card">
      <div className="cl-row">
        <span className="avatar cl-avatar">
          <Icon name={item.kind === "sign" ? "pen" : "upload"} size={19} />
        </span>
        <span className="cl-text">
          <b>{item.title}</b>
          <span>{item.detail}</span>
        </span>
      </div>
      <Link href={item.href} className={"btn cl-btn" + (item.kind === "sign" ? " p" : "")}>
        {item.label}
      </Link>
    </section>
  );
}
