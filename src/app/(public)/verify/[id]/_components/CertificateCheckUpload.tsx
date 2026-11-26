import { Button } from "@/components/ui/Button";

// Upload a PDF to compare its fingerprint with the signed copies. The file is checked and not stored.
export function CertificateCheckUpload({ certificateId }: { certificateId: string }) {
  return (
    <form method="post" action={"/verify/" + encodeURIComponent(certificateId) + "/check"} encType="multipart/form-data" className="auth-f">
      <div className="field">
        <label htmlFor="check-file">Check a PDF against this certificate</label>
        <div className="acts">
          <input id="check-file" name="file" type="file" accept="application/pdf,.pdf" required />
          <Button type="submit">Check file</Button>
        </div>
      </div>
    </form>
  );
}
