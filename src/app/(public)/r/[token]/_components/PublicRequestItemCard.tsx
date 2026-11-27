import { Button, Field, Pill, TextInput } from "@/components/ui";
import type { PublicRequestItem } from "@/server/requests/public/public-request-view";

export interface PublicRequestItemCardProps {
  token: string;
  item: PublicRequestItem;
}

// One checklist item. An open item carries a plain upload form that posts to this request's upload route.
export function PublicRequestItemCard({ token, item }: PublicRequestItemCardProps) {
  if (item.received) {
    return (
      <section className="card" style={{ padding: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <b>{item.title}</b>
          <Pill tone="green">Received</Pill>
        </div>
      </section>
    );
  }
  return (
    <section className="card" style={{ padding: 14 }}>
      <b>{item.title}</b>
      <form
        method="post"
        action={"/r/" + encodeURIComponent(token) + "/upload"}
        encType="multipart/form-data"
        style={{ display: "flex", flexDirection: "column", gap: 12 }}
      >
        <input type="hidden" name="itemId" value={item.id} />
        <Field label="Your name">
          <TextInput name="uploaderName" required maxLength={100} autoComplete="name" />
        </Field>
        <Field label="File">
          <input type="file" name="file" className="input" required accept=".pdf,.png,.jpg,.jpeg,.docx,.xlsx" />
        </Field>
        <p className="foot-note">PDF, PNG, JPEG, DOCX or XLSX, up to 25 MB. A phone photo works.</p>
        <Button type="submit" variant="primary">
          Upload file
        </Button>
      </form>
    </section>
  );
}
