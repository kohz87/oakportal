// A drawn-looking signature for the demo responses: a 160 by 48 RGBA PNG built by hand with node:zlib, so no package is needed.
import { deflateSync } from "node:zlib";
import { pngChunk } from "./png-chunk";

const WIDTH = 160;
const HEIGHT = 48;
const INK = [31, 58, 95, 255];
const RULE = [200, 205, 212, 255];

// Returns the signature as a data URL, the way the signature answer is stored.
export function makeSignaturePng(): string {
  const rowBytes = 1 + WIDTH * 4;
  const raw = new Uint8Array(rowBytes * HEIGHT);
  for (let y = 0; y < HEIGHT; y++) {
    const rowStart = y * rowBytes;
    raw[rowStart] = 0; // filter type: none
    for (let x = 0; x < WIDTH; x++) {
      const at = rowStart + 1 + x * 4;
      raw.set([255, 255, 255, 255], at);
    }
  }
  // A baseline rule under the signature.
  for (let x = 8; x < WIDTH - 8; x++) {
    raw.set(RULE, (38 * rowBytes) + 1 + x * 4);
  }
  // The stroke: a wavy line that rises and falls, two pixels thick.
  for (let x = 6; x < WIDTH - 6; x++) {
    const centre = Math.round(24 + 9 * Math.sin(x / 11) * Math.cos(x / 37));
    for (const y of [centre, centre + 1]) {
      if (y < 0 || y >= HEIGHT) continue;
      raw.set(INK, y * rowBytes + 1 + x * 4);
    }
  }

  const header = new Uint8Array(13);
  const headerView = new DataView(header.buffer);
  headerView.setUint32(0, WIDTH);
  headerView.setUint32(4, HEIGHT);
  header[8] = 8; // bit depth
  header[9] = 6; // colour type: RGBA
  // compression, filter and interlace stay 0

  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const parts = [
    signature,
    pngChunk("IHDR", header),
    pngChunk("IDAT", new Uint8Array(deflateSync(raw))),
    pngChunk("IEND", new Uint8Array(0)),
  ];
  return "data:image/png;base64," + Buffer.concat(parts).toString("base64");
}
