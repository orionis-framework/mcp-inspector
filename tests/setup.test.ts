import assert from "node:assert/strict";
import { test } from "node:test";
import { connectionAdvice } from "@/core/connection/advice";
import { INSPECTOR_ORIGIN, orionisEnvironment } from "@/core/connection/orionis-setup";
import { analyzeTerminalOutput, MAX_TERMINAL_CHARS } from "@/core/connection/terminal";
import { translate } from "@/i18n";
import { MCP_VERSION } from "@/types/mcp";

test("generate Slim MCP settings for hosted, local and IPv6 Inspector origins", () => {
  const hosted = orionisEnvironment(INSPECTOR_ORIGIN);
  assert.deepEqual(hosted.split("\n"), [
    `CORS_ALLOW_ORIGINS="list:['${INSPECTOR_ORIGIN}']"`,
    `CORS_ALLOW_METHODS="list:['POST']"`,
    `CORS_ALLOW_HEADERS="list:['*']"`,
    `CORS_EXPOSE_HEADERS="list:['WWW-Authenticate']"`,
  ]);
  for (const origin of ["http://127.0.0.1:4173", "http://[::1]:5173"]) {
    assert.equal(orionisEnvironment(origin).split("\n")[0],
      `CORS_ALLOW_ORIGINS="list:['${INSPECTOR_ORIGIN}', '${origin}']"`);
  }
  for (const origin of [
    "null", "https://*", "http://localhost:0", "https://user@example.com",
    "https://example.com/", "https://example.com?key=x", "https://example.com#fragment",
    "https://example.com'\nEXTRA=value", "file:///tmp/inspector",
  ]) {
    assert.equal(orionisEnvironment(origin), hosted);
  }
});

const options = {
  origin: INSPECTOR_ORIGIN,
  requestedHeaders: [
    "content-type", "mcp-method", "mcp-name", "mcp-protocol-version",
    "mcp-param-account", "authorization",
  ],
};

const preflight = [
  "HTTP/2 204",
  `Access-Control-Allow-Origin: ${options.origin}`,
  "Access-Control-Allow-Methods: POST",
  `Access-Control-Allow-Headers: ${options.requestedHeaders.join(", ")}`,
  "", "",
].join("\r\n");

test("accept reflected MCP and Bearer header names and reject invalid preflight lists", () => {
  const analyze = (output: string) => analyzeTerminalOutput(output, options);
  assert.equal(analyze(preflight).kind, "preflight");
  assert.equal(analyze(preflight.replace(options.origin, "https://other.example")).kind, "cors");
  assert.equal(analyze(preflight.replace(options.requestedHeaders.join(", "), "*")).kind, "cors");
  assert.equal(analyze(preflight.replace("authorization", "Authorization")).kind, "preflight");
  assert.equal(analyze(preflight.replace("POST", "P OST")).kind, "cors");
  const invalid = analyze(preflight.replace("authorization", "authorization, Bad Header"));
  assert.equal(invalid.kind, "cors");
  assert.match(translate(invalid.title, "es"), /cabeceras/);
});

test("keep incomplete, malformed and denied preflights separate from successful results", () => {
  assert.equal(analyzeTerminalOutput(preflight.trimEnd(), options).kind, "unknown");
  assert.equal(analyzeTerminalOutput(preflight.trimEnd(), { ...options, completeOutput: true }).kind, "preflight");
  assert.equal(analyzeTerminalOutput(preflight.replace("204", "2041"), options).kind, "unknown");
  const denied = analyzeTerminalOutput(preflight + "HTTP/1.1 403 Forbidden\r\n\r\n", options);
  assert.equal(denied.httpStatus, 403);
  assert.equal(denied.kind, "http");
});

test("reject oversized pastes and keep the last recognized connection failure", () => {
  const full = preflight.padStart(MAX_TERMINAL_CHARS, "\n");
  assert.equal(analyzeTerminalOutput(full, options).kind, "preflight");
  assert.equal(analyzeTerminalOutput(full + "x", options).kind, "unknown");
  assert.equal(analyzeTerminalOutput(preflight + "  curl: (6) DNS error", options).kind, "dns");
  assert.equal(analyzeTerminalOutput(preflight + "Error: net::ERR_CERT_AUTHORITY_INVALID", options).kind, "tls");
});

test("explain Orionis HTTP and JSON-RPC failures in both locales", () => {
  const cases = [
    [400, -32020, "MCP-Param-"],
    [400, -32022, MCP_VERSION],
    [403, -32602, "authorize()"],
    [404, -32601, "tools/list"],
    [406, -32600, "text/event-stream"],
    [413, -32600, "MCP_MAX_REQUEST_SIZE"],
    [415, -32600, "Content-Type"],
    [503, -32603, "MCP"],
  ] as const;
  for (const [httpStatus, code, expected] of cases) {
    const key = connectionAdvice({
      httpStatus,
      error: { kind: httpStatus === 403 ? "authentication" : "protocol", code, message: "" },
    });
    assert.ok(key);
    const params = { version: MCP_VERSION, method: "tools/list" };
    const en = translate(key, "en", params);
    const es = translate(key, "es", params);
    assert.notEqual(en, es);
    assert.ok(en.includes(expected));
    assert.ok(es.includes(expected));
  }
});
