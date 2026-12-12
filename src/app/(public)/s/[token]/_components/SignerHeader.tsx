import { Icon } from "@/components/ui/Icon";

// With neutral set (a code-protected link before its code is entered) the header names nothing about the envelope or signer,
// and asks for the code only when the page is the one that takes it (asksCode).
export function SignerHeader({
  companyName,
  title,
  signerName,
  neutral = false,
  asksCode = false,
}: {
  companyName: string;
  title: string;
  signerName: string;
  neutral?: boolean;
  asksCode?: boolean;
}) {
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
      {neutral && !asksCode ? null : (
        <span className="s">
          {neutral ? "Enter the code we email you to continue" : (companyName ? companyName + " · " : "") + "Hello " + signerName}
        </span>
      )}
    </header>
  );
}
