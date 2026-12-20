// One worksheet of an export. Every cell is text. header is row 1 (frozen); rows follow in order.
export interface XlsxSheet {
  name: string;
  header: readonly string[];
  rows: readonly (readonly string[])[];
  /** Column widths in characters, by column index. Missing widths are worked out from the text. */
  widths?: readonly number[];
  /** Add an autofilter over the header and every row. */
  filter: boolean;
}
