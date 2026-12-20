// The link mark's options for the info text editor. tiptap adds target="_blank" and rel by default; the editor-or-source
// check refuses those attributes, so adding a link would flip the box to raw HTML. They are switched off here (the public
// page decides how a link opens).
export const INFO_EDITOR_LINK_OPTIONS = {
  openOnClick: false,
  autolink: false,
  protocols: ["http", "https", "mailto"],
  HTMLAttributes: { target: null, rel: null, class: null },
} as const;
