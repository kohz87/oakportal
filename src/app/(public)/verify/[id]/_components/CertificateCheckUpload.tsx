import { Button } from "@/components/ui/Button";

// Upload a PDF to compare its fingerprint with the signed copies. The file is checked and not stored.
export function CertificateCheckUpload({ certificateId }: { certificateId: string }) {
  return (
    <form method="post" action={"/verify/" + encodeURIComponent(certificateId) + "/check"} encType="multipart/form-data" className="auth-check">
      <label htmlFor="check-file">Check a signed PDF from this envelope</label>
      <p id="check-file-hint">Choose the individual signed PDF of one document, latest version. The certificate, combined files and earlier versions do not match.</p>
      <input id="check-file" name="file" type="file" className="input" accept="application/pdf,.pdf" aria-describedby="check-file-hint" required />
      <Button type="submit" size="sm">
        Check file
      </Button>
    </form>
  );
}
