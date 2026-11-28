import { Icon } from "@/components/ui/Icon";

// With neutral set (a code-protected link before its code is entered) the header names nothing about the envelope or signer.
export function SignerHeader({ companyName, title, signerName, neutral = false }: { companyName: string; title: string; signerName: string; neutral?: boolean }) {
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
      <h1>{neutral ? "Signing link" : title}</h1>
      <span className="s">
        {neutral ? "Enter the code we email you to continue" : (companyName ? companyName + " · " : "") + "Hello " + signerName}
      </span>
    </header>
  );
}
