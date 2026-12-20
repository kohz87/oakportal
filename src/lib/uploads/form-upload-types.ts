// The file types a form question can accept, by real MIME type (as the content check reports them), with the aliases and
// extensions of each. The five byDefault types are today's accepted list; the rest are offered per question.
export const FORM_UPLOAD_TYPES: readonly {
  mime: string;
  aliases: readonly string[];
  label: string;
  extensions: readonly string[];
  byDefault: boolean;
}[] = [
  { mime: "application/pdf", aliases: [], label: "PDF", extensions: [".pdf"], byDefault: true },
  {
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    aliases: [],
    label: "Word",
    extensions: [".docx"],
    byDefault: true,
  },
  {
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    aliases: [],
    label: "Excel",
    extensions: [".xlsx"],
    byDefault: true,
  },
  { mime: "image/png", aliases: [], label: "PNG", extensions: [".png"], byDefault: true },
  { mime: "image/jpeg", aliases: ["image/jpg"], label: "JPEG", extensions: [".jpg", ".jpeg"], byDefault: true },
  {
    mime: "image/heic",
    aliases: ["image/heif", "image/heic-sequence", "image/heif-sequence"],
    label: "HEIC photo",
    extensions: [".heic", ".heif"],
    byDefault: false,
  },
  { mime: "application/msword", aliases: [], label: "Word (older)", extensions: [".doc"], byDefault: false },
  { mime: "application/vnd.ms-excel", aliases: [], label: "Excel (older)", extensions: [".xls"], byDefault: false },
  { mime: "text/csv", aliases: [], label: "CSV", extensions: [".csv"], byDefault: false },
];
