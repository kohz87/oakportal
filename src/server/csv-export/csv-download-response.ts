// A byte-order mark, so spreadsheet programs read the file as UTF-8.
const BOM = String.fromCharCode(0xfeff);

// The CSV download response: UTF-8 with a BOM, an attachment, never cached. X-Export-Truncated says whether the row cap cut it.
export function csvDownloadResponse(input: { fileName: string; csv: string; truncated: boolean }): Response {
  return new Response(BOM + input.csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="' + input.fileName + '"',
      "Cache-Control": "no-store",
      "X-Export-Truncated": input.truncated ? "true" : "false",
    },
  });
}
