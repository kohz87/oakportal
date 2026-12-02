import { ClipName, Icon } from "@/components/ui";
import type { ClientLinkItem } from "../_lib/load-client-link-items";
import { ClientLinkCard } from "./ClientLinkCard";

export interface ClientLinkPhoneProps {
  firmName: string;
  companyName: string;
  /** The first name the client is greeted by; empty greets with just "Hello". */
  greetingName: string;
  items: ClientLinkItem[];
}

// The client's secure-link page inside a phone frame (mockup P.clientlink): the firm's mark and name on top, a greeting by name.
export function ClientLinkPhone({ firmName, companyName, greetingName, items }: ClientLinkPhoneProps) {
  return (
    <div className="phone">
      <div className="cl-top">
        <span className="cl-brand">
          <span className="mk" aria-hidden="true">
            {(firmName.trim()[0] ?? "O").toUpperCase()}
          </span>
          <b>{firmName}</b>
        </span>
        <span className="cl-secure">
          <Icon name="lock" size={13} />
          Secure link
        </span>
      </div>
      <div className="cl-body">
        <h2>{greetingName ? <>Hello <ClipName name={greetingName} /></> : "Hello"}</h2>
        <span className="cl-sub">
          <ClipName name={companyName} /> · {items.length} {items.length === 1 ? "thing" : "things"} left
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
