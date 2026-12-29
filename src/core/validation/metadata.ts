/** Match the metadata grammar used by orionis.mcp.protocol.metavalidation. */
const label = /^[A-Za-z](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/;
const name = /^(?:[A-Za-z0-9](?:[A-Za-z0-9_.-]*[A-Za-z0-9])?)?$/;
const vendor = /^(?:[a-z][a-z0-9_*/-]{0,255}|[a-z0-9][a-z0-9_*/-]{0,240}@[a-z][a-z0-9_*/-]{0,13})$/;
const token = /^[!#$%&'*+.^_\x60|~0-9A-Za-z-]+$/;
const serverInfo = "io.modelcontextprotocol/serverInfo";
const subscriptionId = "io.modelcontextprotocol/subscriptionId";
const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const optionalString = (value: unknown) => value === undefined || typeof value === "string";
function strip(value: string): string {
  let start = 0;
  let end = value.length;
  while (start < end && (value[start] === " " || value[start] === "\t")) start++;
  while (end > start && (value[end - 1] === " " || value[end - 1] === "\t")) end--;
  return value.slice(start, end);
}

// Dynamic content uses datetime.fromisoformat. Date.parse accepts invalid days
// and rejects basic ISO dates, so check calendar and clock components separately.
const clock = /^(?:[01]\d|2[0-3])(?:(:?)[0-5]\d(?:\1[0-5]\d)?)?(?:[.,]\d+)?$/;
export function validTimestamp(value: string): boolean {
  const date = /^(\d{4})(-?)(?:(\d\d)\2(\d\d)|W(\d\d)(?:\2[1-7])?)(?:.(.+))?$/u.exec(value);
  if (!date || date[1] === "0000") return false;
  const [, year, , month, day, week, time] = date;
  const leap = Number(year) % 4 === 0 && (Number(year) % 100 !== 0 || Number(year) % 400 === 0);
  if (week) {
    const jan1 = new Date(year + "-01-01T00:00:00Z").getUTCDay();
    const weeks = jan1 === 4 || (jan1 === 3 && leap) ? 53 : 52;
    if (Number(week) < 1 || Number(week) > weeks) return false;
  } else {
    const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (Number(month) < 1 || Number(month) > 12 ||
        Number(day) < 1 || Number(day) > days[Number(month) - 1]) return false;
  }
  if (!time) return true;
  if (time.endsWith("Z")) return clock.test(time.slice(0, -1));
  const parts = time.split(/[+-]/, 3);
  return parts.length <= 2 && parts.every((part) => clock.test(part));
}

function validKey(key: string): boolean {
  const slash = key.indexOf("/");
  if (slash < 0) return name.test(key);
  const labels = key.slice(0, slash).split(".");
  return labels.every((part) => label.test(part)) &&
    !["modelcontextprotocol", "mcp"].includes(labels[1]) &&
    name.test(key.slice(slash + 1));
}

function validTraceParent(value: string): boolean {
  const parts = /^([0-9a-f]{2})-([0-9a-f]{32})-([0-9a-f]{16})-[0-9a-f]{2}(.*)$/.exec(value);
  return !!parts && parts[1] !== "ff" && !/^0+$/.test(parts[2]) &&
    !/^0+$/.test(parts[3]) && (!parts[4] || (parts[1] !== "00" && parts[4].startsWith("-")));
}

function validTraceState(value: string): boolean {
  const members = value.split(",", 33);
  if (members.length > 32) return false;
  const seen = new Set<string>();
  for (const member of members) {
    const [key, item, extra] = strip(member).split("=", 3);
    if (!vendor.test(key) || seen.has(key) || !item || extra !== undefined ||
        item.length > 256 || /[^\x20-\x7e]/.test(item)) return false;
    seen.add(key);
  }
  return true;
}

function validBaggage(value: string): boolean {
  if (!value) return true;
  return value.split(",").every((member) =>
    member.split(";").every((raw, index) => {
      const part = strip(raw);
      const separator = part.indexOf("=");
      if (separator < 0) return index > 0 && token.test(part);
      const item = strip(part.slice(separator + 1));
      return token.test(part.slice(0, separator)) && !/["\\]|[^\x21-\x7e]/.test(item);
    }),
  );
}

export function validIcons(value: unknown): boolean {
  return value === undefined || (Array.isArray(value) && value.every((icon) => {
    if (!isObject(icon)) return false;
    const { src, sizes, theme, mimeType } = icon;
    return typeof src === "string" && (src.startsWith("https://") || src.startsWith("data:")) &&
      (sizes === undefined || (Array.isArray(sizes) && sizes.every((size) => typeof size === "string"))) &&
      (theme === undefined || theme === "light" || theme === "dark") && optionalString(mimeType);
  }));
}

function validServerInfo(info: unknown): boolean {
  return isObject(info) && typeof info.name === "string" && !!info.name &&
    typeof info.version === "string" && !!info.version &&
    optionalString(info.title) && optionalString(info.description) &&
    optionalString(info.websiteUrl) && validIcons(info.icons);
}

/** JSON.parse can turn a large exponent into Infinity, even inside untyped data. */
export function finiteNumbers(value: unknown): boolean {
  const pending = [value];
  const seen = new WeakSet<object>();
  while (pending.length) {
    const node = pending.pop();
    if (typeof node === "number" && !Number.isFinite(node)) return false;
    if (node && typeof node === "object" && !seen.has(node)) {
      seen.add(node);
      for (const item of Object.values(node)) pending.push(item);
    }
  }
  return true;
}

/** Only the dispatcher can append serverInfo and subscriptionId to an outer result. */
export function validMetadata(value: unknown, method?: string): boolean {
  if (value === undefined) return true;
  if (!isObject(value) || !finiteNumbers(value)) return false;
  for (const key of Object.keys(value)) {
    if (method && key === serverInfo && validServerInfo(value[key])) continue;
    if (method === "subscriptions/listen" && key === subscriptionId) continue;
    if (!validKey(key)) return false;
  }
  const { traceparent, tracestate, baggage } = value;
  return (traceparent === undefined || (typeof traceparent === "string" && validTraceParent(traceparent))) &&
    (tracestate === undefined || (typeof tracestate === "string" && validTraceState(tracestate))) &&
    (baggage === undefined || (typeof baggage === "string" && validBaggage(baggage)));
}

export function validCacheHints(result: Record<string, unknown>): boolean {
  const { ttlMs, cacheScope } = result;
  return (ttlMs === undefined || (typeof ttlMs === "number" && Number.isInteger(ttlMs) && ttlMs >= 0)) &&
    (cacheScope === undefined || cacheScope === "public" || cacheScope === "private");
}

export function validateResultMetadata(method: string, result: Record<string, unknown>): void {
  if (!validMetadata(result._meta, method))
    throw new Error("Invalid MCP result metadata. Check namespaces, trace context and serverInfo.");
  if (result.resultType !== "input_required" &&
      ["server/discover", "tools/list", "resources/list", "resources/templates/list", "resources/read", "prompts/list"].includes(method) &&
      !validCacheHints(result))
    throw new Error("Invalid MCP cache hints. Use a nonnegative integer ttlMs and public or private cacheScope.");
}
