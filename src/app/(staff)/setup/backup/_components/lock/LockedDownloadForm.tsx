import { Button, Field, TextInput } from "@/components/ui";

// Download of a locked backup: the person types the backup password again. The form posts to the download route,
// which answers with the file, or with a short plain-text reason.
export function LockedDownloadForm({ backupId }: { backupId: string }) {
  return (
    <form action={`/setup/backup/${encodeURIComponent(backupId)}/download-locked`} method="post" className="row">
      <Field label="Backup password">
        <TextInput name="password" type="password" autoComplete="off" required />
      </Field>
      <Button type="submit" variant="primary">Download</Button>
    </form>
  );
}
