// The text of a template from before the editor that holds something the editor can't keep, such as a picture: shown as it is stored, with why it can only be read here. html is cleaned already.
export function KeptTemplateText({ html }: { html: string }) {
  return (
    <>
      <div className="li boxed" role="status">
        <span className="a">
          <b>This text can only be read here</b>
          <span>It holds something the editor can&apos;t keep, such as a picture, so sections can&apos;t be added and it can&apos;t be published from here. Documents are made from it as before. For another text, make a new template.</span>
        </span>
      </div>
      <div className="tpl-paper">
        <div className="ProseMirror tpl-page-text" dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </>
  );
}
