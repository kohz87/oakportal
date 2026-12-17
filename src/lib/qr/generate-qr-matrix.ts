import { addQrErrorCorrection } from "./add-qr-error-correction";
import { appendBits } from "./append-bits";
import { encodeQrData } from "./encode-qr-data";
import { QR_SIZE, type QrMatrix } from "./qr-constants";

// The QR Model 2 matrix (Version 6, level M, mask 0) of a certificate's verification address, for drawing on the certificate.
// Throws when the value is over 106 bytes. Ported from Oakcloud's generateCertificateQrMatrix.
export function generateQrMatrix(value: string): QrMatrix {
  const codewords = addQrErrorCorrection(encodeQrData(value));
  const modules = Array.from({ length: QR_SIZE }, () => new Array<boolean>(QR_SIZE).fill(false));
  const isFunction = Array.from({ length: QR_SIZE }, () => new Array<boolean>(QR_SIZE).fill(false));

  const setFunctionModule = (x: number, y: number, dark: boolean) => {
    if (x < 0 || y < 0 || x >= QR_SIZE || y >= QR_SIZE) return;
    modules[y][x] = dark;
    isFunction[y][x] = true;
  };

  const drawFinder = (centerX: number, centerY: number) => {
    for (let dy = -4; dy <= 4; dy += 1) {
      for (let dx = -4; dx <= 4; dx += 1) {
        const distance = Math.max(Math.abs(dx), Math.abs(dy));
        setFunctionModule(centerX + dx, centerY + dy, distance !== 2 && distance !== 4);
      }
    }
  };

  const drawAlignment = (centerX: number, centerY: number) => {
    for (let dy = -2; dy <= 2; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        setFunctionModule(centerX + dx, centerY + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }
    }
  };

  drawFinder(3, 3);
  drawFinder(QR_SIZE - 4, 3);
  drawFinder(3, QR_SIZE - 4);

  for (let i = 0; i < QR_SIZE; i += 1) {
    if (!isFunction[6][i]) setFunctionModule(i, 6, i % 2 === 0);
    if (!isFunction[i][6]) setFunctionModule(6, i, i % 2 === 0);
  }

  const alignmentCenters = [6, 34];
  alignmentCenters.forEach((y) => {
    alignmentCenters.forEach((x) => {
      if (!isFunction[y][x]) drawAlignment(x, y);
    });
  });

  const drawFormatBits = (mask: number) => {
    // Error-correction level M is encoded as 00.
    const data = mask;
    let remainder = data;
    for (let i = 0; i < 10; i += 1) {
      remainder = (remainder << 1) ^ ((remainder >>> 9) * 0x537);
    }
    const bits = ((data << 10) | remainder) ^ 0x5412;
    const getBit = (index: number) => ((bits >>> index) & 1) !== 0;

    for (let i = 0; i <= 5; i += 1) setFunctionModule(8, i, getBit(i));
    setFunctionModule(8, 7, getBit(6));
    setFunctionModule(8, 8, getBit(7));
    setFunctionModule(7, 8, getBit(8));
    for (let i = 9; i < 15; i += 1) setFunctionModule(14 - i, 8, getBit(i));

    for (let i = 0; i < 8; i += 1) setFunctionModule(QR_SIZE - 1 - i, 8, getBit(i));
    for (let i = 8; i < 15; i += 1) setFunctionModule(8, QR_SIZE - 15 + i, getBit(i));
    setFunctionModule(8, QR_SIZE - 8, true);
  };

  // Reserve the format-information modules before data placement.
  drawFormatBits(0);

  const dataBits: number[] = [];
  codewords.forEach((codeword) => appendBits(dataBits, codeword, 8));
  let bitIndex = 0;

  for (let right = QR_SIZE - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vertical = 0; vertical < QR_SIZE; vertical += 1) {
      const upward = ((right + 1) & 2) === 0;
      const y = upward ? QR_SIZE - 1 - vertical : vertical;
      for (let offset = 0; offset < 2; offset += 1) {
        const x = right - offset;
        if (isFunction[y][x]) continue;
        modules[y][x] = bitIndex < dataBits.length ? dataBits[bitIndex] === 1 : false;
        bitIndex += 1;
      }
    }
  }

  // Mask pattern 0: (x + y) is even. Apply only to data/remainder modules.
  for (let y = 0; y < QR_SIZE; y += 1) {
    for (let x = 0; x < QR_SIZE; x += 1) {
      if (!isFunction[y][x] && (x + y) % 2 === 0) {
        modules[y][x] = !modules[y][x];
      }
    }
  }

  // Restore final format bits after masking.
  drawFormatBits(0);

  return { size: QR_SIZE, modules };
}
