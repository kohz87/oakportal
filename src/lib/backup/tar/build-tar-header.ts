import { TAR_BLOCK } from "./tar-types";
import { tarChecksum } from "./tar-checksum";
import { tarOctal } from "./tar-octal";
import { writeAsciiField } from "./write-ascii-field";

const NAME_WIDTH = 100;
const REGULAR_FILE_MODE = 0o644;

// A ustar header block for one regular file. A name longer than 100 bytes is refused rather than split.
export function buildTarHeader(name: string, size: number, mtimeSeconds: number): Uint8Array {
  if (Buffer.byteLength(name, "utf8") > NAME_WIDTH) throw new RangeError("Archive name is too long: " + name);
  const header = new Uint8Array(TAR_BLOCK);
  writeAsciiField(header, 0, NAME_WIDTH, name);
  writeAsciiField(header, 100, 8, tarOctal(REGULAR_FILE_MODE, 8));
  writeAsciiField(header, 108, 8, tarOctal(0, 8));
  writeAsciiField(header, 116, 8, tarOctal(0, 8));
  writeAsciiField(header, 124, 12, tarOctal(size, 12));
  writeAsciiField(header, 136, 12, tarOctal(mtimeSeconds, 12));
  writeAsciiField(header, 148, 8, "        ");
  writeAsciiField(header, 156, 1, "0");
  writeAsciiField(header, 257, 6, "ustar\0");
  writeAsciiField(header, 263, 2, "00");
  writeAsciiField(header, 329, 8, tarOctal(0, 8));
  writeAsciiField(header, 337, 8, tarOctal(0, 8));
  writeAsciiField(header, 148, 8, tarOctal(tarChecksum(header), 7) + " ");
  return header;
}
