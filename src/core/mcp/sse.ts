import type { StreamEvent } from "../../types/mcp";
import { consumeUtf8, MAX_BYTES } from "./body";

const MAX_EVENTS = 500;

/** Incremental SSE parsing. Does not reconnect or replay requests with possible side effects. */
export async function consumeSse(
  response: Response,
  onEvent: (event: StreamEvent) => boolean,
  signal: AbortSignal,
  maxBytes = MAX_BYTES,
  onBytes?: (total: number) => void,
): Promise<number> {
  if (!response.body) throw new Error("SSE response has no readable body");
  let buffer = "";
  let lastChunkEndedInCr = false;
  let events = 0;
  let event = "message";
  let id: string | undefined;
  let lines: string[] = [];
  const dispatch = (): boolean => {
    if (lines.length === 0) {
      event = "message";
      return false;
    }
    if (++events > MAX_EVENTS)
      throw new Error("SSE stream exceeds the 500 event inspection limit");
    const raw = lines.join("\n");
    const data: unknown = JSON.parse(raw);
    const stop = onEvent({
      at: new Date().toISOString(),
      event: event || "message",
      data,
      ...(id ? { id } : {}),
    });
    event = "message";
    lines = [];
    return stop;
  };
  // Dispatch only on an empty line. Discard an incomplete event at EOF.
  return consumeUtf8(response, signal, (text) => {
    if (lastChunkEndedInCr && text.startsWith("\n")) text = text.slice(1);
    lastChunkEndedInCr = text.endsWith("\r");
    buffer += text.replace(/\r\n?/g, "\n");
    while (true) {
      const end = buffer.indexOf("\n");
      if (end < 0) return false;
      const line = buffer.slice(0, end);
      buffer = buffer.slice(end + 1);
      if (!line) {
        if (dispatch()) return true;
        signal.throwIfAborted();
        continue;
      }
      if (line.startsWith(":")) continue;
      const colon = line.indexOf(":");
      const field = colon < 0 ? line : line.slice(0, colon);
      let value = colon < 0 ? "" : line.slice(colon + 1);
      if (value.startsWith(" ")) value = value.slice(1);
      if (field === "data") lines.push(value);
      else if (field === "event") event = value;
      else if (field === "id" && !value.includes("\0")) id = value;
    }
  }, onBytes, maxBytes);
}
