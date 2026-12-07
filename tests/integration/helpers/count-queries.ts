import net from "node:net";

// Runs the function and counts the statements it sent to Postgres (extended-protocol Bind and simple Query messages on
// any socket to the test database port). For tests that keep a page's query count from growing with its data.
export async function countQueries<T>(run: () => Promise<T>): Promise<{ result: T; queries: number }> {
  const port = Number(new URL(process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL ?? "postgres://x@localhost:5434/x").port);
  const original = net.Socket.prototype.write;
  let queries = 0;
  net.Socket.prototype.write = function (this: net.Socket, chunk: unknown, ...rest: unknown[]) {
    if (this.remotePort === port && Buffer.isBuffer(chunk)) {
      for (let offset = 0; offset + 5 <= chunk.length; offset += 1 + chunk.readInt32BE(offset + 1)) {
        if (chunk[offset] === 0x42 || chunk[offset] === 0x51) queries += 1;
        if (chunk.readInt32BE(offset + 1) < 4) break;
      }
    }
    return (original as (...args: unknown[]) => boolean).call(this, chunk, ...rest);
  } as typeof net.Socket.prototype.write;
  try {
    const result = await run();
    return { result, queries };
  } finally {
    net.Socket.prototype.write = original;
  }
}
