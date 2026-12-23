import { convertOakDoc, type ConvertedOakDoc } from "@/lib/templates/oak-doc/to-tiptap/convert-oak-doc";

// Converts a made-up Word file, its sections numbered s1, s2 and so on.
export async function convertSample(bytes: Uint8Array): Promise<ConvertedOakDoc> {
  let id = 0;
  return convertOakDoc(bytes, () => "s" + ++id);
}
