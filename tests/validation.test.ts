import assert from "node:assert/strict";
import { test } from "node:test";
import { McpClient } from "@/core/mcp/client";
import { runSafeTests } from "@/core/testing/runner";
import {
  evaluate,
  validateJsonSchema,
  validatePromptResult,
  validateResourceResult,
  validateToolResult,
  validUriTemplate,
  type Snapshot,
} from "@/core/validation";
import { fieldKind, invalidField, parseField } from "@/core/validation/form";
import { validMetadata, validateResultMetadata } from "@/core/validation/metadata";
import { translateGenerated } from "@/i18n";
import { MCP_VERSION, type RpcRequest } from "@/types/mcp";

const info = { "io.modelcontextprotocol/serverInfo": { name: "test", version: "1.24.0" } };
const subscription = { "io.modelcontextprotocol/subscriptionId": "sub" };
const trace = {
  traceparent: "00-0af7651916cd43dd8448eb211c80319c-00f067aa0ba902b7-01",
  tracestate: "vendor=value,other=second",
  baggage: "user=alice;secure,region=us%20west",
  "org.example/widget": { open: true },
};
const text = { type: "text", text: "ok" };
const resource = { uri: "docs://index", text: "ok" };

test("Orionis reserves dispatcher metadata on outer results and validates trace context", () => {
  assert.ok(validMetadata(trace));
  assert.ok(validMetadata({ ...trace, ...info }, "tools/call"));
  assert.ok(validMetadata({ ...info, ...subscription }, "subscriptions/listen"));
  assert.ok(!validMetadata(subscription, "resources/read"));
  assert.ok(!validMetadata(info));
  for (const key of ["bad key", "9example/abc", "org.example/-bad", "extra/slash/key", "org.mcp/override"])
    assert.ok(!validMetadata({ [key]: 1 }), key);
  for (const bad of [
    { traceparent: "00-" + "0".repeat(32) + "-" + "1".repeat(16) + "-01" },
    { traceparent: "ff-" + "1".repeat(32) + "-" + "1".repeat(16) + "-01" },
    { traceparent: 4 }, { tracestate: "vendor=x,vendor=y" }, { baggage: "bad key=value" },
    { "io.modelcontextprotocol/serverInfo": { name: "test", version: "1", icons: [{ src: "file:///x" }] } },
  ]) assert.throws(() => validateResultMetadata("tools/list", { _meta: bad }), /metadata/);
});

test("validate nested resource and prompt metadata, ISO timestamps and all content families", () => {
  const content = [
    { ...text, _meta: trace },
    { type: "image", data: "aA==", mimeType: "image/png" },
    { type: "audio", data: "aA==", mimeType: "audio/wav" },
    { type: "resource", resource: { ...resource, _meta: trace } },
    { type: "resource_link", name: "docs", uri: resource.uri, icons: [{ src: "data:image/png;base64,aA==" }] },
  ];
  assert.equal(validateToolResult("test", { _meta: info, content })[0].status, "Passed");
  for (const [lastModified, expected] of [
    ["2024-02-29T04:05:06.0001-05:00", "Passed"], ["20260203T000000Z", "Passed"],
    ["2025-W12-2", "Passed"], ["2025-02-29", "Failed"], ["2026-01-01T24:00", "Failed"],
    ["invalid", "Failed"],
  ]) {
    const result = { messages: [{ role: "user" as const, content: { ...text, annotations: { lastModified } } }] };
    assert.equal(validatePromptResult("test", result)[0].status, expected, lastModified);
  }
  for (const block of [
    { ...text, _meta: info },
    { type: "resource", resource: { ...resource, _meta: subscription } },
    { type: "resource_link", name: "x", uri: "test:x", size: -1 },
    { type: "image", mimeType: "image/png", data: "not base64!" },
    { ...text, annotations: { priority: 2 } },
  ]) assert.equal(validateToolResult("test", { content: [block] })[0].status, "Failed");
  assert.equal(validateResourceResult(resource.uri, { contents: [{ ...resource, _meta: info }] })[0].status, "Failed");
});

test("reject malformed cache hints before retaining responses and localize errors", async () => {
  const result = { contents: [resource], _meta: info };
  let calls = 0;
  const client = new McpClient({
    endpoint: "https://example.test/mcp",
    fetchImpl: async (_, init) => {
      const { id } = JSON.parse(String(init?.body)) as RpcRequest;
      calls++;
      return Response.json({
        id, jsonrpc: "2.0", result: { ...result, ttlMs: 60000, cacheScope: calls === 1 ? "invalid" : "private" },
      });
    },
  });
  await assert.rejects(client.readResource(resource.uri), /cache hints/);
  assert.match(translateGenerated(client.records[0].error!.message, "es"), /caché/);
  await client.readResource(resource.uri);
  await client.readResource(resource.uri);
  assert.equal(calls, 2);
  assert.equal(client.records.at(-1)?.cached, true);
  for (const ttlMs of [-1, true, 0.5, "0"])
    assert.throws(() => validateResultMetadata("server/discover", { ttlMs }), /ttlMs/);
  assert.equal(validateResourceResult(resource.uri, { ...result, ttlMs: 0 })[0].status, "Passed");
});

test("reject nonfinite JSON data even without an output schema", () => {
  const value = JSON.parse('{"nested":[1e999]}');
  const checked = validateJsonSchema({ type: "object" }, value);
  assert.equal(checked.valid, false);
  assert.equal(checked.limited, false);
  assert.equal(validMetadata({ "org.example/value": value }), false);
  assert.equal(validateToolResult("test", { content: [], structuredContent: value })[0].status, "Failed");
});

test("safe inspection checks all advertised catalogs without executing a tool or reading resources", async () => {
  const methods: string[] = [];
  const results: Record<string, object> = {
    "server/discover": { supportedVersions: [MCP_VERSION], capabilities: { tools: {}, prompts: {}, resources: {} } },
    "tools/list": { tools: [{ name: "weather", inputSchema: { type: "object" }, annotations: { readOnlyHint: "yes" } }] },
    "resources/list": { resources: [{ name: "docs", uri: resource.uri, size: -1 }] },
    "resources/templates/list": { resourceTemplates: [{ name: "doc", uriTemplate: "docs://{id}", _meta: trace }] },
    "prompts/list": { prompts: [{ name: "prompt", arguments: [{ name: "id", title: 42 }] }] },
  };
  const client = new McpClient({
    endpoint: "https://example.test/mcp",
    fetchImpl: async (_, init) => {
      const { id, method } = JSON.parse(String(init?.body)) as RpcRequest;
      methods.push(method);
      return Response.json({
        id, jsonrpc: "2.0", result: { ...results[method], resultType: "complete", _meta: info },
      });
    },
  });
  const { tests } = await runSafeTests(client);
  assert.deepEqual(methods, Object.keys(results));
  const failed = tests.filter((entry) => entry.status === "Failed");
  assert.deepEqual(failed.map((item) => item.component), ["tool:weather", "resource:docs://index", "prompt:prompt"]);
  for (const finding of failed) assert.notEqual(translateGenerated(finding.recommendation, "es"), finding.recommendation);
});

test("validate absolute URI templates and shared resource names", () => {
  assert.ok(validUriTemplate("docs://folder/{name}{?fields*,limit:3}"));
  for (const uri of ["folder/{id}", "docs://{id:0}", "docs://{id", "docs://bad%zz/{id}"])
    assert.ok(!validUriTemplate(uri), uri);
  const snapshot: Snapshot = {
    records: [], tools: [], prompts: [],
    resources: [{ name: "docs", uri: resource.uri }],
    templates: [{ name: "docs", uriTemplate: "docs://{id}" }],
  };
  assert.equal(evaluate(snapshot).find((entry) => entry.component === "template:docs://{id}")?.status, "Failed");
});

test("preserve typed JSON from msgspec unions, dictionaries, recursive fields and required enums", () => {
  const limit = { anyOf: [{ type: "integer" }, { type: "null" }] };
  const mode = { enum: [false, null, "on"] };
  const options = { type: "object", properties: { q: { type: "string" } }, required: ["q"] };
  const schema = { type: "object", properties: { limit, mode, options }, required: ["limit", "mode"] };
  const args = {
    limit: parseField(fieldKind(limit, true), true, "2"),
    mode: parseField(fieldKind(mode, true), true, "false"),
    options: parseField(fieldKind(options, false), false, ""),
  };
  assert.deepEqual(JSON.parse(JSON.stringify(args)), { limit: 2, mode: false });
  assert.ok(validateJsonSchema(schema, JSON.parse(JSON.stringify(args))).valid);
  assert.equal(fieldKind(options, true), "group");
  assert.equal(parseField("enum", true, "null"), null);
  assert.equal(parseField("string", true, ""), "");
  assert.equal(parseField("string", false, ""), undefined);
  assert.equal(parseField("json", true, "{bad}"), invalidField);
  assert.equal(parseField("json", true, "[1e999]"), invalidField);
  for (const field of [{ type: "object" }, { $ref: "#/$defs/Node" }])
    assert.deepEqual(parseField(fieldKind(field, true), true, '{"q":"test"}'), { q: "test" });
});
