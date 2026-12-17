import { APP_VERSION } from "../../version";
import { redact, redactUrl } from "../../utils/redact";
import { sanitizeRecord } from "../../utils/sanitize";
import {
  MCP_VERSION,
  type CompletionReference,
  type CompletionResult,
  type DiscoveryResult,
  type ErrorKind,
  type JsonObject,
  type McpResult,
  type Prompt,
  type PromptResult,
  type RequestOptions,
  type RequestRecord,
  type Resource,
  type ResourceResult,
  type ResourceTemplate,
  type RpcRequest,
  type SubscriptionFilter,
  type Tool,
  type ToolResult,
} from "../../types/mcp";
import { boundValue, encodeHeader, headerBindings, parameterHeaders, type HeaderBinding } from "./headers";
import { consumeSse } from "./sse";
import {
  validateCompletionResult,
  validateDiscoveryResult,
  validateInputRequiredResult,
  validateSubscriptionAcknowledgement,
  validateSubscriptionFilter,
} from "./contracts";

export class McpError extends Error {
  constructor(
    public kind: ErrorKind,
    message: string,
    public code?: number,
    public data?: unknown,
  ) {
    super(message);
    this.name = "McpError";
  }
}
export interface ClientOptions {
  endpoint: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
  onRecord?: (record: RequestRecord) => void;
  fetchImpl?: typeof fetch;
}
const cacheable = new Set([
  "server/discover",
  "tools/list",
  "resources/list",
  "resources/templates/list",
  "prompts/list",
  "resources/read",
]);
const catalogs = new Set([
  "tools/list",
  "resources/list",
  "resources/templates/list",
  "prompts/list",
]);
const supported = new Set([
  ...cacheable,
  "tools/call",
  "prompts/get",
  "completion/complete",
  "subscriptions/listen",
]);
const object = (value: unknown): value is JsonObject =>
  !!value && typeof value === "object" && !Array.isArray(value);
const MAX_BYTES = 5_000_000;

function httpFailure(status: number): string {
  if (status === 404)
    return "HTTP 404: endpoint path not found. An HTTP service responded; check the MCP URL and route.";
  if (status === 410)
    return "HTTP 410: this endpoint is no longer available. Check the current MCP URL.";
  if (status === 405)
    return "HTTP 405: this endpoint does not allow POST. Check the MCP route and transport.";
  if (status === 401 || status === 403)
    return `HTTP ${status}: authentication, authorization or Origin policy rejected the request`;
  if (status >= 500)
    return `HTTP ${status}: the server or gateway failed to handle the request. MCP validity could not be verified.`;
  return `HTTP ${status}: the endpoint rejected the request. Inspect the response and endpoint configuration.`;
}

/** Diagnose Bearer failures only when Fetch exposes the Orionis challenge. */
function authenticationFailure(response: Response): string | undefined {
  const challenge = response.headers.get("www-authenticate")?.trim() ?? "";
  if (response.status === 400 && /^Bearer\s+error="invalid_request"$/i.test(challenge))
    return "HTTP 400: invalid_request (Bearer). Send exactly one Authorization header.";
  if (response.status === 401 && /^Bearer\s+error="invalid_token"$/i.test(challenge))
    return "HTTP 401: invalid_token (Bearer). Check the access token and its expiration.";
  if (response.status === 401 || response.status === 403)
    return httpFailure(response.status);
}

/** Require an identifiable HTML block page, not a server payload mentioning a vendor. */
function isNetworkBlockPage(body: string, contentType?: string): boolean {
  return (
    contentType === "text/html" &&
    /<(?:html|title|h1)\b/i.test(body) &&
    /forti(?:guard|net)/i.test(body) &&
    (/<title>\s*Web Filter Violation\s*<\/title>/i.test(body) ||
      /<h[1-3][^>]*>[^<]*(?:FortiGuard|Fortinet)[^<]*(?:access blocked|acceso bloqueado)[^<]*<\/h[1-3]>/i.test(body))
  );
}

export function validateEndpoint(endpoint: string): string {
  let url: URL;
  try {
    url = new URL(endpoint);
    // URL() silently repairs missing authority slashes and backslashes in HTTP URLs.
    if (!/^[a-z]+:\/\/[^/\\?#]/i.test(endpoint) || /[\s\\]/.test(endpoint) || url.port === "0")
      throw new TypeError();
  } catch {
    throw new McpError(
      "validation",
      "Enter a complete HTTP or HTTPS MCP endpoint URL",
    );
  }
  if (!["http:", "https:"].includes(url.protocol))
    throw new McpError(
      "validation",
      "Only HTTP and HTTPS endpoints are supported",
    );
  if (url.username || url.password)
    throw new McpError(
      "validation",
      "Credentials in endpoint URLs are not allowed. Use authentication settings.",
    );
  if (endpoint.includes("#"))
    throw new McpError("validation", "Endpoint URLs cannot contain fragments");
  return url.href;
}

async function readBody(
  response: Response,
  signal: AbortSignal,
): Promise<string> {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  const abort = () => {
    void reader.cancel().catch(() => undefined);
  };
  signal.addEventListener("abort", abort, { once: true });
  try {
    while (true) {
      signal.throwIfAborted();
      const part = await reader.read();
      signal.throwIfAborted();
      if (part.done) return text + decoder.decode();
      size += part.value.byteLength;
      if (size > MAX_BYTES)
        throw new McpError(
          "protocol",
          "Response exceeds the 5 MB inspection limit",
        );
      text += decoder.decode(part.value, { stream: true });
    }
  } finally {
    signal.removeEventListener("abort", abort);
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

/** One immutable endpoint/authentication context. All caches and credentials die with this instance. */
export class McpClient {
  private endpointValue: string;
  get endpoint(): string {
    return this.endpointValue;
  }
  readonly records: RequestRecord[] = [];
  readonly rejectedTools: { name: string; reason: string }[] = [];
  private readonly headers: Record<string, string>;
  private readonly secrets: string[];
  private readonly fetchImpl: typeof fetch;
  private readonly cache = new Map<
    string,
    { expires: number; value: McpResult }
  >();
  private readonly controllers = new Set<AbortController>();
  private readonly activeHeaders = new Set<Record<string, string>>();
  private readonly toolBindings = new Map<string, HeaderBinding[]>();
  private readonly config: Pick<ClientOptions, "timeoutMs" | "onRecord">;
  private readonly instanceId = crypto.randomUUID();
  private discovery?: DiscoveryResult;
  private sequence = 0;
  private disconnected = false;
  constructor(config: ClientOptions) {
    // Never retain the caller's config or its original credential headers.
    this.config = { timeoutMs: config.timeoutMs, onRecord: config.onRecord };
    this.endpointValue = validateEndpoint(config.endpoint);
    this.headers = { ...config.headers };
    const names = new Set<string>();
    for (const key of Object.keys(this.headers)) {
      const name = key.toLowerCase();
      if (names.has(name))
        throw new McpError("validation", "Duplicate authentication header names are not allowed");
      names.add(name);
      if (
        /^(mcp-|content-type$|accept$|host$|origin$|cookie$|referer$|sec-|proxy-)/i.test(
          key,
        )
      )
        throw new McpError(
          "validation",
          `Header ${key} is controlled by the transport or browser`,
        );
    }
    try {
      new Headers(this.headers);
    } catch {
      throw new McpError(
        "validation",
        "Authentication headers contain an invalid name or value",
      );
    }
    const querySecrets = [...new URL(this.endpoint).searchParams.values()];
    this.secrets = [
      ...Object.values(this.headers).flatMap((value) => [
        value,
        value.trim(),
        value.trim().replace(/^Bearer\s+/i, ""),
      ]),
      ...querySecrets,
    ].filter(Boolean);
    this.fetchImpl = config.fetchImpl ?? globalThis.fetch.bind(globalThis);
  }
  clearCache(): void {
    this.cache.clear();
  }
  disconnect(): void {
    this.disconnected = true;
    this.controllers.forEach((controller) => controller.abort());
    for (const headers of [this.headers, ...this.activeHeaders])
      for (const key of Object.keys(headers)) delete headers[key];
    this.activeHeaders.clear();
    this.secrets.length = 0;
    this.endpointValue = redactUrl(this.endpointValue);
    this.discovery = undefined;
    this.cache.clear();
    this.toolBindings.clear();
    this.rejectedTools.length = 0;
  }
  private safe<T>(value: T): T {
    return redact(value, this.secrets) as T;
  }
  /** Sanitize operational state before export or retaining it after disconnect. */
  sanitize<T>(value: T): T {
    return this.safe(value);
  }
  private safeResult(result: McpResult): McpResult {
    const safe = this.safe(result);
    // Standard discriminators are protocol evidence, not echoed credential data.
    if (result.resultType === "complete" || result.resultType === "input_required")
      safe.resultType = result.resultType;
    if (result.cacheScope === "private" || result.cacheScope === "public")
      safe.cacheScope = result.cacheScope;
    return safe;
  }
  private safeEnvelope(value: unknown, id: string): unknown {
    const safe = this.safe(value);
    if (!object(value) || !object(safe)) return safe;
    if (value.jsonrpc === "2.0") safe.jsonrpc = "2.0";
    // Preserve only the ID generated by this client, never a mismatched server value.
    if (value.id === id) safe.id = id;
    if (object(value.result)) safe.result = this.safeResult(value.result);
    return safe;
  }
  private safeRequest(request: RpcRequest): RpcRequest {
    const safe = this.safe(request);
    return {
      ...safe,
      jsonrpc: request.jsonrpc,
      id: request.id,
      method: request.method,
      params: { ...safe.params, _meta: structuredClone(request.params._meta) },
    };
  }
  private safeHeaders(headers: Record<string, string>): Record<string, string> {
    const safe = this.safe(headers);
    for (const name of ["Content-Type", "Accept", "MCP-Protocol-Version", "MCP-Method"])
      safe[name] = headers[name];
    return safe;
  }
  private operationalResult(method: string, result: McpResult): McpResult {
    // Names, schemas, URIs and opaque pagination cursors are executable contracts.
    // Substring redaction here changes requests (e.g. an endpoint's ?region=eu
    // must not replace "eu" inside an enum or a tool name). Evidence is separate.
    if (catalogs.has(method)) return structuredClone(result);
    if (result.resultType === "input_required" && typeof result.requestState === "string")
      return { ...this.safeResult(result), requestState: result.requestState };
    if (method === "server/discover")
      return {
        ...this.safeResult(result),
        supportedVersions: structuredClone(result.supportedVersions),
        capabilities: structuredClone(result.capabilities),
      };
    return this.safeResult(result);
  }
  private publish(record: RequestRecord): void {
    // Redaction must not corrupt client-owned identity or generate duplicate rows,
    // nor turn a correct envelope/header into a false protocol violation (?v=2).
    const safe = sanitizeRecord(record, (value) => this.safe(value));
    const index = this.records.findIndex((item) => item.id === record.id);
    if (index < 0) this.records.push(safe);
    else this.records[index] = safe;
    if (this.records.length > 500) this.records.shift();
    this.config.onRecord?.(safe);
  }
  async request<T extends McpResult = McpResult>(
    method: string,
    params: JsonObject = {},
    options: RequestOptions = {},
  ): Promise<T> {
    if (this.disconnected)
      throw new McpError(
        "cancelled",
        "Client is disconnected. Create a new connection before sending requests.",
      );
    if (!supported.has(method))
      throw new McpError("validation", "Unsupported MCP method");
    options.signal?.throwIfAborted();
    const id = `orionis-${this.instanceId}-${++this.sequence}`;
    const request: RpcRequest = {
      jsonrpc: "2.0",
      id,
      method,
      params: {
        ...params,
        _meta: {
          "io.modelcontextprotocol/protocolVersion": MCP_VERSION,
          "io.modelcontextprotocol/clientCapabilities": {},
          "io.modelcontextprotocol/clientInfo": {
            name: "orionis-mcp-inspector",
            version: APP_VERSION,
          },
          ...(method === "tools/call" ? { progressToken: id } : {}),
        },
      },
    };
    const headers: Record<string, string> = {
      ...this.headers,
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "MCP-Protocol-Version": MCP_VERSION,
      "MCP-Method": method,
    };
    const safeRequest = this.safeRequest(request);
    const configuredHeaders = this.safeHeaders(headers);
    if (method === "tools/call") {
      const bindings = typeof params.name === "string" && this.toolBindings.get(params.name);
      if (!bindings || !object(params.arguments))
        throw new McpError("validation", "List and select a valid tool before executing it");
      try {
        const mirrored = parameterHeaders(bindings, params.arguments);
        Object.assign(headers, mirrored);
        Object.assign(configuredHeaders, this.safe(mirrored));
        // A neutral header alias or Base64 encoding must not undo argument redaction.
        for (const binding of bindings) {
          if (Object.hasOwn(mirrored, binding.header) &&
              boundValue(binding, params.arguments) !== boundValue(binding, safeRequest.params.arguments))
            configuredHeaders[binding.header] = "[REDACTED]";
        }
      } catch (error) {
        throw new McpError("validation", this.safe(error instanceof Error ? error.message : String(error)));
      }
    }
    if (["tools/call", "prompts/get", "resources/read"].includes(method)) {
      const field = method === "resources/read" ? "uri" : "name";
      headers["MCP-Name"] = encodeHeader(String(params[field]));
      configuredHeaders["MCP-Name"] = params[field] === safeRequest.params[field]
        ? headers["MCP-Name"]
        : "[REDACTED]";
    }
    const record: RequestRecord = {
      id,
      endpoint: redactUrl(this.endpoint),
      method,
      startedAt: new Date().toISOString(),
      durationMs: 0,
      request: safeRequest,
      configuredHeaders,
      accessibleHeaders: {},
      bytes: 0,
      events: [],
    };
    const key = JSON.stringify([method, params]);
    const hit = this.cache.get(key);
    if (
      !options.bypassCache &&
      !options.validateResult &&
      hit &&
      hit.expires > Date.now()
    ) {
      record.cached = true;
      record.response = this.safeEnvelope({ jsonrpc: "2.0", id, result: hit.value }, id);
      this.publish(record);
      return structuredClone(hit.value) as T;
    }
    // A refresh invalidates the earlier result even when the new response rejects caching.
    this.cache.delete(key);
    const controller = new AbortController();
    this.controllers.add(controller);
    this.activeHeaders.add(headers);
    const abort = () => controller.abort();
    options.signal?.addEventListener("abort", abort, { once: true });
    let timedOut = false;
    const timeoutMs = options.timeoutMs ?? this.config.timeoutMs ?? 15000;
    const timer =
      timeoutMs > 0
        ? setTimeout(() => {
            timedOut = true;
            controller.abort();
          }, timeoutMs)
        : undefined;
    const started = performance.now();
    this.publish(record);
    try {
      // The only application data network boundary. Browser handles OPTIONS preflight automatically.
      const response = await this.fetchImpl(this.endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify(request),
        signal: controller.signal,
        mode: "cors",
        credentials: "omit",
        redirect: "error",
        cache: "no-store",
        referrerPolicy: "no-referrer",
      });
      record.httpStatus = response.status;
      controller.signal.throwIfAborted();
      const authFailure = authenticationFailure(response);
      if (authFailure) this.clearCache();
      record.accessibleHeaders = this.safe(
        Object.fromEntries(response.headers.entries()),
      );
      const contentType = response.headers
        .get("content-type")
        ?.split(";")[0]
        ?.trim()
        ?.toLowerCase();
      let envelope: unknown;
      // An HTTP error stream is not a successful MCP stream. Do not wait for an
      // unbounded error body and then misreport an already-observed status as a timeout.
      if (!response.ok && contentType === "text/event-stream") {
        void response.body?.cancel().catch(() => undefined);
        throw new McpError(
          authFailure ? "authentication" : "http",
          authFailure ?? httpFailure(response.status),
        );
      }
      if (contentType === "text/event-stream") {
        let accepted: SubscriptionFilter | undefined;
        let previousProgress = -Infinity;
        record.bytes = await consumeSse(
          response,
          (event) => {
            const data = event.data;
            if (!object(data) || data.jsonrpc !== "2.0")
              throw new McpError("protocol", "Invalid JSON-RPC SSE message");
            if ("id" in data) {
              if ("method" in data)
                throw new McpError(
                  "protocol",
                  "Server-initiated requests are not supported by the stateless protocol",
                );
              if (method === "subscriptions/listen" && "result" in data && !accepted)
                throw new McpError("protocol", "Subscription stream must begin with acknowledgment");
              envelope = data;
            } else {
              if (
                "result" in data ||
                "error" in data ||
                typeof data.method !== "string" ||
                !data.method.startsWith("notifications/")
              )
                throw new McpError(
                  "protocol",
                  "Expected a JSON-RPC notification",
                );
              if (method === "tools/call" && data.method === "notifications/progress") {
                const p = data.params;
                if (!object(p) || p.progressToken !== id ||
                    typeof p.progress !== "number" || !Number.isFinite(p.progress) ||
                    p.progress <= previousProgress ||
                    ("total" in p && !Number.isFinite(p.total)) ||
                    ("message" in p && typeof p.message !== "string"))
                  throw new McpError("protocol", "Invalid or uncorrelated tool progress notification");
                previousProgress = p.progress;
              }
              if (method === "subscriptions/listen") {
                const p = object(data.params) ? data.params : {};
                const meta = object(p._meta) ? p._meta : {};
                if (meta["io.modelcontextprotocol/subscriptionId"] !== id)
                  throw new McpError(
                    "protocol",
                    "Subscription notification ID does not match",
                  );
                if (
                  !accepted &&
                  data.method !== "notifications/subscriptions/acknowledged"
                )
                  throw new McpError(
                    "protocol",
                    "Subscription stream must begin with acknowledgment",
                  );
                if (data.method === "notifications/subscriptions/acknowledged") {
                  if (accepted)
                    throw new McpError("protocol", "Duplicate subscription acknowledgment");
                  validateSubscriptionAcknowledgement(p.notifications, params.notifications);
                  accepted = p.notifications;
                }
                const filter = accepted!;
                const allowed: Record<string, boolean> = {
                  "notifications/subscriptions/acknowledged": true,
                  "notifications/tools/list_changed":
                    filter.toolsListChanged === true,
                  "notifications/prompts/list_changed":
                    filter.promptsListChanged === true,
                  "notifications/resources/list_changed":
                    filter.resourcesListChanged === true,
                  "notifications/resources/updated":
                    typeof p.uri === "string" &&
                    !!filter.resourceSubscriptions?.includes(p.uri),
                };
                if (!allowed[data.method])
                  throw new McpError(
                    "protocol",
                    "Received an unrequested subscription notification",
                  );
              }
              if (
                data.method.endsWith("/list_changed") ||
                data.method === "notifications/resources/updated"
              )
                this.clearCache();
            }
            record.events.push(this.safe(event));
            if (record.events.length > 500) record.events.shift();
            options.onEvent?.(this.safe(event));
            record.durationMs = performance.now() - started;
            this.publish(record);
            return envelope !== undefined;
          },
          controller.signal,
        );
        if (envelope === undefined)
          throw new McpError(
            "protocol",
            "SSE stream ended before a final JSON-RPC response",
          );
      } else {
        const body = await readBody(response, controller.signal);
        record.bytes = new TextEncoder().encode(body).byteLength;
        record.response = this.safe(body);
        if (isNetworkBlockPage(body, contentType))
          throw new McpError(
            "http",
            `HTTP ${response.status}: the response contains a FortiGuard network restriction page. Ask the network administrator to review access to this endpoint; MCP validity could not be verified.`,
          );
        try {
          envelope = JSON.parse(body);
          record.response = this.safeEnvelope(envelope, id);
        } catch {
          // Preserve the readable body for HTTP errors and non-JSON endpoints.
        }
        const rpcError =
          contentType === "application/json" && object(envelope) &&
          envelope.jsonrpc === "2.0" && object(envelope.error) &&
          Number.isInteger(envelope.error.code) && typeof envelope.error.message === "string"
            ? envelope.error
            : undefined;
        if (authFailure) {
          throw new McpError(
            "authentication",
            authFailure,
            typeof rpcError?.code === "number" ? rpcError.code : undefined,
          );
        }
        if (!response.ok && !rpcError)
          throw new McpError("http", httpFailure(response.status));
        if (contentType !== "application/json")
          throw new McpError(
            response.ok ? "protocol" : "http",
            `HTTP ${response.status}: not a valid MCP response. Expected application/json or text/event-stream; received ${contentType ?? "no Content-Type"}.`,
          );
        if (envelope === undefined)
          throw new McpError(
            "protocol",
            "Not a valid MCP response: the response body is not valid JSON.",
          );
      }
      record.response = this.safeEnvelope(envelope, id);
      if (
        !object(envelope) ||
        envelope.jsonrpc !== "2.0" ||
        "method" in envelope ||
        "result" in envelope === "error" in envelope
      )
        throw new McpError(
          "protocol",
          "Not a valid MCP response: expected a JSON-RPC 2.0 envelope with one result or error.",
        );
      if (
        envelope.id !== id &&
        !(!response.ok && envelope.id === undefined && "error" in envelope)
      )
        throw new McpError(
          "protocol",
          "Response ID does not match the request",
        );
      if ("error" in envelope) {
        const error = envelope.error;
        if (
          !object(error) ||
          !Number.isInteger(error.code) ||
          typeof error.message !== "string"
        )
          throw new McpError("protocol", "Malformed JSON-RPC error");
        throw new McpError(
          "protocol",
          this.safe(error.message),
          error.code as number,
          this.safe(error.data),
        );
      }
      if (!response.ok) throw new McpError("http", `HTTP ${response.status}`);
      if (method === "subscriptions/listen" && contentType !== "text/event-stream")
        throw new McpError("protocol", "Subscription success requires an acknowledged SSE stream");
      if (!object(envelope.result))
        throw new McpError("protocol", "JSON-RPC result must be an object");
      const result = envelope.result as McpResult;
      if (method === "server/discover") {
        validateDiscoveryResult(result);
        if (!result.supportedVersions.includes(MCP_VERSION))
          throw new McpError(
            "protocol",
            `Server does not advertise MCP ${MCP_VERSION}`,
          );
      }
      if (
        result.resultType !== undefined &&
        !["complete", "input_required"].includes(result.resultType)
      )
        throw new McpError(
          "protocol",
          `Unrecognized resultType: ${String(result.resultType)}`,
        );
      if (result.resultType === "input_required") validateInputRequiredResult(method, result);
      if (method === "completion/complete") validateCompletionResult(result);
      if (
        method === "subscriptions/listen" &&
        (!object(result._meta) ||
          result._meta["io.modelcontextprotocol/subscriptionId"] !== id)
      )
        throw new McpError(
          "protocol",
          "Subscription completion ID does not match",
        );
      if (result.resultType !== "input_required")
        options.validateResult?.(result);
      controller.signal.throwIfAborted();
      if (
        cacheable.has(method) &&
        !/(?:^|,)\s*no-(?:store|cache)\s*(?:,|=|$)/i.test(response.headers.get("cache-control") ?? "") &&
        result.resultType !== "input_required" &&
        !("inputResponses" in params) &&
        !("requestState" in params) &&
        Number.isSafeInteger(result.ttlMs) &&
        (result.ttlMs ?? 0) > 0 &&
        ["public", "private"].includes(result.cacheScope ?? "")
      ) {
        this.cache.set(key, {
          expires: Date.now() + Math.min(result.ttlMs!, 86400000),
          value: this.operationalResult(method, result),
        });
        if (this.cache.size > 200)
          this.cache.delete(this.cache.keys().next().value!);
      }
      return this.operationalResult(method, result) as T;
    } catch (error) {
      let failure: McpError;
      if (controller.signal.aborted)
        failure = new McpError(
          timedOut ? "timeout" : "cancelled",
          timedOut
            ? `Request timed out after ${timeoutMs} ms`
            : "Request cancelled",
        );
      else if (error instanceof McpError) failure = error;
      else if (error instanceof SyntaxError)
        failure = new McpError("protocol", "Invalid JSON in SSE event");
      else if (error instanceof TypeError)
        failure = new McpError(
          "network",
          record.httpStatus === undefined
            ? "No accessible HTTP response. The browser cannot distinguish DNS, TLS certificate, firewall, CORS, mixed content or redirect failures. Check the browser network panel or analyze terminal output; MCP validity and endpoint existence are unverified."
            : `HTTP ${record.httpStatus}: the connection was interrupted while reading the response. MCP validity could not be verified.`,
        );
      else
        failure = new McpError(
          "protocol",
          error instanceof Error ? error.message : String(error),
        );
      // Construct a fresh error so a stack created from an untrusted raw message cannot retain credentials.
      failure = new McpError(
        failure.kind,
        this.safe(failure.message),
        failure.code,
        this.safe(failure.data),
      );
      record.error = {
        kind: failure.kind,
        message: failure.message,
        ...(failure.code === undefined ? {} : { code: failure.code }),
      };
      throw failure;
    } finally {
      if (timer !== undefined) clearTimeout(timer);
      options.signal?.removeEventListener("abort", abort);
      this.controllers.delete(controller);
      this.activeHeaders.delete(headers);
      for (const key of Object.keys(headers)) delete headers[key];
      record.durationMs = performance.now() - started;
      this.publish(record);
    }
  }
  async discover(options?: RequestOptions): Promise<DiscoveryResult> {
    const result = await this.request<DiscoveryResult>(
      "server/discover",
      {},
      options,
    );
    this.discovery = result;
    return result;
  }
  private async list<T>(
    method: string,
    field: string,
    options?: RequestOptions,
  ): Promise<T[]> {
    const entries: T[] = [];
    const seen = new Set<string>();
    let cursor: string | undefined;
    for (let page = 0; page < 100; page++) {
      const result = await this.request(
        method,
        cursor === undefined ? {} : { cursor },
        options,
      );
      if (!Array.isArray(result[field]))
        throw new McpError(
          "protocol",
          `${method} result must contain an array: ${field}`,
        );
      entries.push(...(result[field] as T[]));
      if (entries.length > 10000)
        throw new McpError(
          "protocol",
          "Catalog exceeds the 10,000 item inspection limit",
        );
      if (result.nextCursor === undefined) return entries;
      if (typeof result.nextCursor !== "string" || seen.has(result.nextCursor))
        throw new McpError("protocol", "Invalid or repeated pagination cursor");
      cursor = result.nextCursor;
      seen.add(cursor);
    }
    throw new McpError(
      "protocol",
      "Pagination exceeds the 100 page inspection limit",
    );
  }
  async listTools(options?: RequestOptions): Promise<Tool[]> {
    const tools = await this.list<Tool>("tools/list", "tools", options);
    this.rejectedTools.length = 0;
    this.toolBindings.clear();
    const seen = new Set<string>();
    const duplicates = new Set<string>();
    for (const tool of tools) {
      if (object(tool) && typeof tool.name === "string") {
        if (seen.has(tool.name)) duplicates.add(tool.name);
        seen.add(tool.name);
      }
    }
    return tools.filter((tool) => {
      try {
        if (
          !object(tool) ||
          typeof tool.name !== "string" ||
          !object(tool.inputSchema)
        )
          throw new Error("Tool name and inputSchema are required");
        if (!/^[A-Za-z0-9_.-]{1,128}$/.test(tool.name) || tool.inputSchema.type !== "object")
          throw new Error("Tool names must match [A-Za-z0-9_.-]{1,128} and inputSchema must declare type object");
        if (duplicates.has(tool.name))
          throw new Error(
            "Duplicate tool name is ambiguous and cannot be executed",
          );
        this.toolBindings.set(tool.name, headerBindings(tool.inputSchema));
        return true;
      } catch (error) {
        this.rejectedTools.push({
          name: this.safe(typeof tool?.name === "string" ? tool.name : "(unnamed)"),
          reason: this.safe(error instanceof Error ? error.message : String(error)),
        });
        return false;
      }
    });
  }
  async listResources(options?: RequestOptions): Promise<Resource[]> {
    const items = await this.list<Resource>(
      "resources/list",
      "resources",
      options,
    );
    if (
      items.some(
        (item) =>
          !object(item) ||
          typeof item.name !== "string" ||
          typeof item.uri !== "string",
      )
    )
      throw new McpError(
        "protocol",
        "Resource catalog entries require string name and uri fields",
      );
    return items;
  }
  async listResourceTemplates(
    options?: RequestOptions,
  ): Promise<ResourceTemplate[]> {
    const items = await this.list<ResourceTemplate>(
      "resources/templates/list",
      "resourceTemplates",
      options,
    );
    if (
      items.some(
        (item) =>
          !object(item) ||
          typeof item.name !== "string" ||
          typeof item.uriTemplate !== "string",
      )
    )
      throw new McpError(
        "protocol",
        "Resource template entries require string name and uriTemplate fields",
      );
    return items;
  }
  async listPrompts(options?: RequestOptions): Promise<Prompt[]> {
    const items = await this.list<Prompt>("prompts/list", "prompts", options);
    if (
      items.some(
        (item) =>
          !object(item) ||
          typeof item.name !== "string" ||
          (item.arguments !== undefined &&
            (!Array.isArray(item.arguments) ||
              item.arguments.some(
                (arg) => !object(arg) || typeof arg.name !== "string",
              ))),
      )
    )
      throw new McpError(
        "protocol",
        "Prompt catalog entries require a string name and valid argument descriptors",
      );
    return items;
  }
  callTool(
    name: string,
    args: JsonObject,
    options?: RequestOptions,
  ): Promise<ToolResult> {
    return this.request("tools/call", { name, arguments: args }, options);
  }
  readResource(uri: string, options?: RequestOptions): Promise<ResourceResult> {
    return this.request("resources/read", { uri }, options);
  }
  getPrompt(
    name: string,
    args: Record<string, string>,
    options?: RequestOptions,
  ): Promise<PromptResult> {
    return this.request("prompts/get", { name, arguments: args }, options);
  }
  complete(
    ref: CompletionReference,
    argument: { name: string; value: string },
    context?: { arguments: Record<string, string> },
    options?: RequestOptions,
  ): Promise<CompletionResult> {
    if (!this.discovery?.capabilities.completions)
      return Promise.reject(
        new McpError(
          "validation",
          "Server has not declared completions support",
        ),
      );
    return this.request(
      "completion/complete",
      { ref, argument, ...(context ? { context } : {}) },
      options,
    );
  }
  listen(
    notifications: SubscriptionFilter,
    options?: RequestOptions,
  ): Promise<McpResult> {
    try {
      validateSubscriptionFilter(notifications);
    } catch (error) {
      return Promise.reject(new McpError("validation", (error as Error).message));
    }
    const caps = this.discovery?.capabilities;
    if (
      !caps ||
      (notifications.toolsListChanged && !caps.tools?.listChanged) ||
      (notifications.promptsListChanged && !caps.prompts?.listChanged) ||
      (notifications.resourcesListChanged && !caps.resources?.listChanged) ||
      (notifications.resourceSubscriptions?.length &&
        !caps.resources?.subscribe)
    )
      return Promise.reject(
        new McpError(
          "validation",
          "Subscription filter requires capabilities advertised by this server",
        ),
      );
    return this.request(
      "subscriptions/listen",
      { notifications },
      { timeoutMs: 0, ...options },
    );
  }
}
