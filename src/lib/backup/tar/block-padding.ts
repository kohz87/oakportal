import { TAR_BLOCK } from "./tar-types";

// Zero bytes needed after a file's data to reach the next 512-byte block.
export function blockPadding(size: number): number {
  return (TAR_BLOCK - (size % TAR_BLOCK)) % TAR_BLOCK;
}
