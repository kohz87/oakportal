import { ButtonLink } from "@/components/ui/ButtonLink";

// On the pages of an agreement that was started from Generate documents: the batch is kept, and this leads to it. The Back of these pages leads there too (?back=, choose-back-href.ts).
export function BatchWaiting({ href, isStarted = false }: { href: string; isStarted?: boolean }) {
  return (
    <div className="li boxed billing-banner billing-banner-ok" role="status">
      <span className="a">
        <span>{isStarted ? "The documents you were making can use this agreement now, also while it is a draft. They are kept as you left them." : "The documents you were making are kept as you left them. The one that needs this agreement can be made once it is started."}</span>
      </span>
      <span className="acts">
        <ButtonLink href={href} size="sm" variant={isStarted ? "primary" : undefined}>
          Go on with your documents
        </ButtonLink>
      </span>
    </div>
  );
}
