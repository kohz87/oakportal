import { Card } from "@/components/ui";

// The wording of a section that is still a Word file, as it reads from the file, where the editor will stand once it is converted. html comes from our own renderer, which escapes every value.
export function WordSectionCard({ html }: { html: string }) {
  return (
    <Card title="Wording in the Word file" subtitle="Convert it to edit it here. Fields in green are filled in when a document is made." className="grow">
      <div className="pdf tpl-preview" dangerouslySetInnerHTML={{ __html: html }} />
    </Card>
  );
}
