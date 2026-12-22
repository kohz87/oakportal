"use client";

import { useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { ToolbarButton } from "@/components/editor/ToolbarButton";
import { INFO_EDITOR_LINK_OPTIONS } from "../_lib/info-editor-link-options";
import { Button, Dialog, Field, FieldWarning, TextInput } from "@/components/ui";

export interface InfoTextEditorProps {
  /** The HTML the editor starts with. Changes from outside are not shown; the editor keeps what the person typed. */
  value: string;
  onChange: (html: string) => void;
  /** Spoken name of the editing area and the toolbar. */
  label: string;
  minHeight?: number;
}

// A small rich text box for info blocks, help text and FAQ answers: bold, italic, bullet and numbered lists, and links.
// No headings or code; the server sanitises the HTML on save, so what is kept is what the public page shows.
export function InfoTextEditor({ value, onChange, label, minHeight = 120 }: InfoTextEditorProps) {
  // The editor keeps the callbacks it was made with, so the latest onChange is read through a ref.
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [linkOpen, setLinkOpen] = useState(false);
  const [href, setHref] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false,
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        underline: false,
        link: { ...INFO_EDITOR_LINK_OPTIONS, protocols: [...INFO_EDITOR_LINK_OPTIONS.protocols] },
      }),
    ],
    content: value,
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editorProps: { attributes: { class: "info-text-body", "aria-label": label } },
    onUpdate: ({ editor: current }) => onChangeRef.current(current.isEmpty ? "" : current.getHTML()),
  });

  const openLink = () => {
    setHref(editor?.getAttributes("link").href ?? "");
    setLinkError(null);
    setLinkOpen(true);
  };

  const closeLink = () => setLinkOpen(false);

  // Only web and mail addresses are kept. A bare address gets https:// (or mailto: when it has an @).
  const applyLink = () => {
    if (!editor) return;
    const typed = href.trim();
    if (typed === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      closeLink();
      return;
    }
    const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(typed);
    const address = hasScheme ? typed : typed.includes("@") ? "mailto:" + typed : "https://" + typed;
    if (!/^(https?:\/\/|mailto:)\S+$/i.test(address)) {
      setLinkError("Use a web address starting with http, https or mailto.");
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: address }).run();
    closeLink();
  };

  const linkActive = editor?.isActive("link") ?? false;

  return (
    <div className="info-text-editor">
      <div className="info-text-toolbar" role="toolbar" aria-label={`${label}: formatting`}>
        <ToolbarButton label="Bold" active={editor?.isActive("bold") ?? false} disabled={!editor} onClick={() => editor?.chain().focus().toggleBold().run()}>
          <b>B</b>
        </ToolbarButton>
        <ToolbarButton label="Italic" active={editor?.isActive("italic") ?? false} disabled={!editor} onClick={() => editor?.chain().focus().toggleItalic().run()}>
          <i>I</i>
        </ToolbarButton>
        <span className="tpl-sep" aria-hidden="true" />
        <ToolbarButton
          label="Bullet list"
          name="List, bulleted"
          active={editor?.isActive("bulletList") ?? false}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          • List
        </ToolbarButton>
        <ToolbarButton
          label="Numbered list"
          name="1. List, numbered"
          active={editor?.isActive("orderedList") ?? false}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        >
          1. List
        </ToolbarButton>
        <span className="tpl-sep" aria-hidden="true" />
        <ToolbarButton label="Link" active={linkActive} disabled={!editor} onClick={openLink}>
          Link
        </ToolbarButton>
      </div>
      <div className="info-text-area" style={{ minHeight }}>
        <EditorContent editor={editor} />
      </div>
      <Dialog open={linkOpen} onClose={closeLink} label="Add link">
        <div className="stack form-gap">
          <Field label="Web address">
            <TextInput type="text" inputMode="url" value={href} placeholder="https://" onChange={(event) => setHref(event.target.value)} />
          </Field>
          {linkError ? <FieldWarning>{linkError}</FieldWarning> : null}
          <p className="foot-note">Leave the box empty and apply to remove the link.</p>
          <div className="acts">
            <Button variant="primary" onClick={applyLink}>
              Apply
            </Button>
            <Button onClick={closeLink}>Cancel</Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
