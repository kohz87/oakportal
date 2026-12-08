import { CopyButton } from "@/app/(staff)/_shared/CopyButton";

// The redirect URI to register in the Microsoft Entra app. The server worked it out the way sign-in builds it (APP_URL and the hosts this
// install serves), so it is the one sign-in sends. Null: there is no https (or localhost) address, so sign-in cannot be switched on yet.
export function RedirectUriCopy({ uri }: { uri: string | null | undefined }) {
  if (!uri) {
    return <p className="foot-note">This site has no https address yet, so there is no redirect URI to register and sign-in cannot be switched on. Ask whoever runs the server to set the site&apos;s address to its https address.</p>;
  }
  return (
    <p className="foot-note">
      Redirect URI to register in Entra: <code>{uri}</code> <CopyButton text={uri} label="Copy" noun="Redirect URI" size="sm" />
    </p>
  );
}
