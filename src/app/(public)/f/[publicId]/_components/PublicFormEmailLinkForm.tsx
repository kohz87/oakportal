import { Button, Field, TextInput } from "@/components/ui";

export interface PublicFormEmailLinkFormProps {
  /** The page's post address for the draft email. */
  action: string;
  /** The draft's token, posted back so the page can keep the link on screen. */
  draftToken: string;
  /** The key of the page the person is on (the page parameter), so the page comes back at the same place. */
  pageKey?: string | null;
}

// "Email me this link": a plain form, so it works with script off. Its button is secondary; the page's Submit stays the one
// primary action.
export function PublicFormEmailLinkForm({ action, draftToken, pageKey = null }: PublicFormEmailLinkFormProps) {
  return (
    <form method="post" action={action} encType="multipart/form-data" className="pub-email-link">
      <input type="hidden" name="draft" value={draftToken} />
      {pageKey ? <input type="hidden" name="page" value={pageKey} /> : null}
      <Field label="Your email address">
        <TextInput type="email" name="email" autoComplete="email" required maxLength={320} />
      </Field>
      <p className="foot-note">The link holds what you have saved so far. If you typed more since, save again first.</p>
      <Button type="submit" variant="default" icon="send">
        Email me this link
      </Button>
    </form>
  );
}
