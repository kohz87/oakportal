import { Icon } from "@/components/ui";
import type { ClientLinkItem } from "../_lib/load-client-link-items";
import { ClientLinkCard } from "./ClientLinkCard";

export interface ClientLinkPhoneProps {
  firmName: string;
  companyName: string;
  items: ClientLinkItem[];
}

// The client's secure-link page inside a phone frame (mockup P.clientlink).
export function ClientLinkPhone({ firmName, companyName, items }: ClientLinkPhoneProps) {
  return (
    <div className="phone">
      <div className="cl-top">
        <b>{firmName}</b>
        <span className="cl-secure">
          <Icon name="lock" size={13} />
          Secure link
        </span>
      </div>
      <div className="cl-body">
        <h2>Hello</h2>
        <span className="cl-sub">
          {companyName} · {items.length} {items.length === 1 ? "thing" : "things"} left
        </span>
        <div className="bar">
          <span style={{ width: "0%" }} />
        </div>
        {items.map((item) => (
          <ClientLinkCard key={item.key} item={item} />
        ))}
        {items.length === 0 ? <p className="cl-foot">Nothing is waiting for this client.</p> : null}
        <p className="cl-foot">Client links are personal and expire after 30 days.</p>
      </div>
    </div>
  );
}
