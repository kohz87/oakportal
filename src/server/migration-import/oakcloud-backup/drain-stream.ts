// Last stage of the extraction pipeline: the splitter writes the files, so the bytes that reach here are discarded.
export async function drainStream(source: AsyncIterable<unknown>): Promise<void> {
  for await (const chunk of source) void chunk;
}
