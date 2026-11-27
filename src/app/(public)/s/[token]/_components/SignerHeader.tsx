import { Icon } from "@/components/ui/Icon";

export function SignerHeader({ companyName, title, signerName }: { companyName: string; title: string; signerName: string }) {
  return (
    <header className="card">
      <div className="card-h">
        <div className="brand">
          <span className="mk" aria-hidden="true">O</span>
          <b>Oakportal</b>
        </div>
        <span className="s esg-lock">
          <Icon name="lock" size={13} />
          Secure link
        </span>
      </div>
      <h1>{title}</h1>
      <span className="s">
        {companyName ? companyName + " · " : ""}Hello {signerName}
      </span>
    </header>
  );
}
