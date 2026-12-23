import { Button } from "@/components/ui/Button";
import { TextInput } from "@/components/ui/TextInput";

// A plain GET form. It goes to /verify/lookup, which redirects to the certificate page for the typed ID.
export function CertificateLookupForm({ defaultId }: { defaultId: string }) {
  return (
    <form method="get" action="/verify/lookup" className="auth-f">
      <div className="field">
        <label htmlFor="certificate-id">Certificate or signature ID</label>
        <div className="auth-lookup">
          <TextInput id="certificate-id" name="id" className="mono" autoComplete="off" spellCheck={false} defaultValue={defaultId} />
          <Button type="submit" variant="primary">
            Check
          </Button>
        </div>
      </div>
    </form>
  );
}
