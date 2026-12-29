export const MAX_BYTES = 5_000_000;

/** Count bytes read from Fetch even on cancellation or invalid UTF-8. */
export async function consumeUtf8(
  response: Response,
  signal: AbortSignal,
  consume: (chunk: string) => boolean,
  onBytes?: (total: number) => void,
  maxBytes = MAX_BYTES,
): Promise<number> {
  if (!response.body) return 0;
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  const abort = () => {
    void reader.cancel().catch(() => undefined);
  };
  signal.addEventListener("abort", abort, { once: true });
  try {
    while (true) {
      signal.throwIfAborted();
      const { done, value } = await reader.read();
      signal.throwIfAborted();
      if (value) {
        bytes += value.byteLength;
        onBytes?.(bytes);
        if (bytes > maxBytes)
          throw new Error("Response exceeds the 5 MB inspection limit");
      }
      let chunk: string;
      try {
        // Flush the decoder at EOF so a truncated final code point is rejected.
        chunk = decoder.decode(value, { stream: !done });
      } catch {
        throw new Error("Invalid UTF-8 in MCP response");
      }
      if ((chunk && consume(chunk)) || done) return bytes;
    }
  } finally {
    signal.removeEventListener("abort", abort);
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}
