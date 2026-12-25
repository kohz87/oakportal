// The stylesheet of the response PDF: a 12-column grid, labels above value boxes, signature boxes, info blocks, FAQ and repeat cards. Print
// output, so plain ink and grey rather than the app's tokens. Nothing from the form is put in here.
export const PDF_STYLE = `
body { font-family: Arial, Helvetica, sans-serif; color: #1f2937; font-size: 10.5pt; line-height: 1.4; margin: 0; }
h1, h2, h3 { margin: 0 0 6px; color: #111827; }
h1 { font-size: 18pt; }
h2 { font-size: 14pt; }
h3 { font-size: 12pt; }
.masthead { border-bottom: 1px solid #d1d5db; padding-bottom: 10px; margin-bottom: 14px; }
.masthead img.logo { max-height: 48px; max-width: 180px; display: block; margin-bottom: 8px; }
.meta { color: #6b7280; font-size: 9pt; margin-top: 4px; }
.description { margin: 0 0 14px; white-space: pre-wrap; }
.grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 8px 12px; }
.field { page-break-inside: avoid; break-inside: avoid; }
.label { font-size: 9pt; color: #6b7280; margin-bottom: 2px; }
.value { border: 1px solid #d1d5db; border-radius: 4px; padding: 6px 8px; min-height: 18px; white-space: pre-wrap; word-break: break-word; }
.value.empty { color: #9ca3af; }
.value img.signature { display: block; max-width: 260px; max-height: 72px; }
.note { font-size: 8pt; color: #6b7280; margin-top: 2px; }
.file-name { margin: 0 0 2px; word-break: break-word; }
.info { page-break-inside: avoid; break-inside: avoid; }
.info p { margin: 0 0 6px; }
.faq-item { margin-bottom: 8px; page-break-inside: avoid; }
.faq-question { font-weight: 700; margin-bottom: 2px; }
.repeat { grid-column: 1 / -1; margin-top: 8px; }
.repeat-hint { color: #6b7280; font-size: 9pt; margin: 0 0 8px; }
.repeat-card { border: 1px solid #d1d5db; border-radius: 6px; padding: 8px; margin-bottom: 8px; page-break-inside: avoid; break-inside: avoid; }
.repeat-card-title { font-weight: 700; margin-bottom: 6px; }
.footer-band { font-size: 8pt; color: #6b7280; width: 100%; text-align: center; }
`;
