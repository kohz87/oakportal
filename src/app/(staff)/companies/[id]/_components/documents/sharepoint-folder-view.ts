// The linked folder as the card and the header need it.
export interface SharePointFolderView {
  name: string;
  /** An https address, or null (then the name is shown without a link). */
  url: string | null;
  checked: string | null;
}
