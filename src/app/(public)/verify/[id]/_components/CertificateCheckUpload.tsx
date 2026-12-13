import { Button } from "@/components/ui/Button";

// Upload a PDF to compare its fingerprint with the signed copies. The file is checked and not stored.
export function CertificateCheckUpload({ certificateId }: { certificateId: string }) {
  return (
    <form method="post" action={"/verify/" + encodeURIComponent(certificateId) + "/check"} encType="multipart/form-data" className="auth-check">
      <label htmlFor="check-file">Check a signed PDF from this envelope</label>
      <p id="check-file-hint">Choose the signed PDF of one document, latest version, with or without the certificate at the end. The certificate on its own, earlier versions and files you have combined yourself do not match.</p>
      <input id="check-file" name="file" type="file" className="input" accept="application/pdf,.pdf" aria-describedby="check-file-hint" required />
      <Button type="submit" size="sm">
        Check file
      </Button>
    </form>
  );
}
