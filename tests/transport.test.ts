import assert from "node:assert/strict";
import { test } from "node:test";
import { McpClient } from "@/core/mcp/client";
import { encodeHeader, headerBindings, parameterHeaders } from "@/core/mcp/headers";
import { consumeSse } from "@/core/mcp/sse";
import { MCP_VERSION, type RpcRequest, type StreamEvent } from "@/types/mcp";
import { APP_VERSION } from "@/version";

const endpoint = "https://example.test/mcp";
const jsonrpc = "2.0";
const encoder = new TextEncoder();
const subscriptionId = "io.modelcontextprotocol/subscriptionId";
const discovery = {
  supportedVersions: [MCP_VERSION],
  capabilities: { tools: { listChanged: true }, resources: { subscribe: true } },
  _meta: { "io.modelcontextprotocol/serverInfo": { name: "server", version: "1.24.0" } },
};
const reply = (id: string, result: unknown) => ({ jsonrpc, id, result });
const frame = (data: unknown) => "data: " + JSON.stringify(data) + "\r\n\r\n";
const eventStream = { headers: { "Content-Type": "text/event-stream" } };

function fixture(handler: (request: RpcRequest, headers: Headers) => Response) {
  return new McpClient({
    // Force substring redaction on every generated request identifier.
    endpoint: endpoint + "?region=orionis",
    headers: { Authorization: "Bearer private-credential" },
    fetchImpl: async (_, init) => {
      assert.equal(init?.method, "POST");
      assert.equal(init.credentials, "omit");
      assert.equal(init.redirect, "error");
      assert.equal(init.referrerPolicy, "no-referrer");
      const request = JSON.parse(String(init.body)) as RpcRequest;
      const headers = new Headers(init.headers);
      assert.equal(headers.get("Accept"), "application/json, text/event-stream");
      assert.equal(headers.get("Content-Type"), "application/json");
      assert.equal(headers.get("MCP-Method"), request.method);
      assert.equal(headers.get("MCP-Protocol-Version"), MCP_VERSION);
      assert.equal(headers.has("Mcp-Session-Id"), false);
      assert.deepEqual(request.params._meta, {
        "io.modelcontextprotocol/protocolVersion": MCP_VERSION,
        "io.modelcontextprotocol/clientCapabilities": {},
        "io.modelcontextprotocol/clientInfo": { name: "orionis-mcp-inspector", version: APP_VERSION },
        ...(request.method === "tools/call" ? { progressToken: request.id } : {}),
      });
      return handler(request, headers);
    },
  });
}

test("tool headers mirror exact parameters and progress survives redaction", async () => {
  const inputSchema = {
    type: "object",
    properties: {
      nested: {
        type: "object",
        properties: { password: { type: "string", "x-mcp-header": "Alias" } },
      },
      active: { type: "boolean", "x-mcp-header": "Active" },
      count: { type: "integer", "x-mcp-header": "Count" },
      optional: { type: "string", "x-mcp-header": "Optional" },
    },
  };
  const args = { nested: { password: " clave🔑 " }, active: false, count: 0, optional: null };
  const encoded = "=?base64?" + Buffer.from(args.nested.password).toString("base64") + "?=";
  const client = fixture(({ method, id, params }, headers) => {
    if (method === "tools/list")
      return Response.json(reply(id, { tools: [{ name: "demo", inputSchema }] }));
    assert.equal(method, "tools/call");
    assert.deepEqual(params.arguments, args);
    assert.equal(headers.get("MCP-Name"), "demo");
    assert.equal(headers.get("Mcp-Param-Alias"), encoded);
    assert.equal(headers.get("Mcp-Param-Active"), "false");
    assert.equal(headers.get("Mcp-Param-Count"), "0");
    assert.equal(headers.has("Mcp-Param-Optional"), false);
    const progress = {
      jsonrpc, method: "notifications/progress",
      params: { progress: 1, progressToken: id, message: "private-credential", token: "hidden" },
    };
    return new Response(frame(progress) + frame(reply(id, { content: [] })), eventStream);
  });
  await client.listTools();
  const events: StreamEvent[] = [];
  await client.callTool("demo", args, { onEvent: (event) => events.push(event) });
  const record = client.records.at(-1)!;
  assert.equal(record.configuredHeaders["Mcp-Param-Alias"], "[REDACTED]");
  for (const stream of [events, record.events]) {
    assert.deepEqual(stream[0].data, {
      jsonrpc, method: "notifications/progress",
      params: { progress: 1, progressToken: record.id, message: "[REDACTED]", token: "[REDACTED]" },
    });
    assert.deepEqual(stream[1].data, reply(record.id, { content: [] }));
  }
  assert.doesNotMatch(JSON.stringify(record), /private-credential|clave|hidden/);
});

test("header bindings reject ambiguous or unsafe values before execution", () => {
  const field = { type: "integer", "x-mcp-header": "Count" };
  const schema = { properties: { count: field } };
  assert.throws(() => headerBindings({
    properties: { count: field, alias: { ...field, "x-mcp-header": "count" } },
  }), /unique/);
  assert.throws(() => headerBindings({ anyOf: [schema] }), /reachable/);
  assert.throws(() => parameterHeaders(schema, { count: 2 ** 53 }), /Invalid value/);
  assert.match(encodeHeader("=?base64?YWJj?="), /^=\?base64\?PT9/);
});

test("fragmented SSE accepts comments, split UTF-8, CRLF and multiline JSON", async () => {
  const text = ": keepalive\r\n\r\nevent:\r\nid: 5\r\ndata: {\r\ndata: \"text\":\"🌟\"}\r\n\r\ndata: {}";
  const bytes = encoder.encode(text);
  const response = new Response(new ReadableStream({
    start(controller) {
      for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
      controller.close();
    },
  }), eventStream);
  const events: StreamEvent[] = [];
  const size = await consumeSse(response, (event) => {
    events.push(event);
    return false;
  }, new AbortController().signal);
  assert.equal(size, bytes.length);
  assert.deepEqual(events.map(({ id, event, data }) => ({ id, event, data })), [
    { id: "5", event: "message", data: { text: "🌟" } },
  ]);
});

test("SSE enforces inspection limits across events and bytes", async () => {
  const signal = new AbortController().signal;
  let events = 0;
  await assert.rejects(consumeSse(new Response(frame({}).repeat(501)), () => {
    events++;
    return false;
  }, signal), /500 event/);
  assert.equal(events, 500);
  await assert.rejects(consumeSse(new Response(frame({})), () => false, signal, 5), /inspection limit/);
});

test("HTTP subscriptions preserve the accepted filter and only its updates", async () => {
  const uri = "demo://records/42";
  const accepted = { resourceSubscriptions: [uri] };
  let requested = uri;
  const client = fixture(({ method, id }) => {
    if (method === "server/discover") return Response.json(reply(id, discovery));
    const _meta = { [subscriptionId]: id };
    const ack = { jsonrpc, method: "notifications/subscriptions/acknowledged", params: { _meta, notifications: accepted } };
    const update = { jsonrpc, method: "notifications/resources/updated", params: { _meta, uri: requested } };
    return new Response(frame(ack) + ": keepalive\n\n" + frame(update) + frame(reply(id, { _meta })), eventStream);
  });
  await client.discover();
  await client.listen({ ...accepted, toolsListChanged: true });
  const record = client.records.at(-1)!;
  assert.equal(record.events.length, 3);
  assert.deepEqual(record.events[1].data, {
    jsonrpc, method: "notifications/resources/updated", params: { _meta: { [subscriptionId]: record.id }, uri },
  });
  requested = "demo://records/43";
  await assert.rejects(client.listen(accepted), /unrequested subscription/);
});

test("cancelling a live stream retains received bytes and stops queued events", async () => {
  const controller = new AbortController();
  let received = 0;
  const client = fixture(({ id, method }) => {
    if (method === "server/discover") return Response.json(reply(id, discovery));
    const _meta = { [subscriptionId]: id };
    const ack = frame({ jsonrpc, method: "notifications/subscriptions/acknowledged", params: { _meta, notifications: {} } });
    const bytes = encoder.encode(ack + frame(reply(id, { _meta })));
    received = bytes.length;
    return new Response(bytes, eventStream);
  });
  await client.discover();
  await assert.rejects(client.listen({}, {
    signal: controller.signal,
    onEvent: () => controller.abort(),
  }), { kind: "cancelled" });
  const record = client.records.at(-1)!;
  assert.equal(record.bytes, received);
  assert.equal(record.events.length, 1);
});

test("invalid UTF-8 is a protocol error, while HTTP rejections retain their classification", async () => {
  const malformed = Uint8Array.of(0x22, 0xf0, 0x90);
  for (const type of ["application/json", "text/event-stream"]) {
    const client = fixture(() => new Response(malformed, { headers: { "Content-Type": type } }));
    await assert.rejects(client.discover(), { kind: "protocol", message: /UTF-8/ });
    assert.equal(client.records[0].bytes, malformed.length);
  }
  const unauthorized = fixture(() => new Response(malformed, { status: 401 }));
  await assert.rejects(unauthorized.discover(), { kind: "authentication" });
  const saturated = fixture(() => Response.json({
    jsonrpc, error: { code: -32603, message: "Request capacity unavailable" },
  }, { status: 503 }));
  await assert.rejects(saturated.discover(), { kind: "protocol", code: -32603 });
});

test("progress requires an explicit progressToken on that request", async () => {
  const client = fixture(({ id }) => new Response(frame({
    jsonrpc, method: "notifications/progress", params: { progressToken: id, progress: 1 },
  }) + frame(reply(id, discovery)), eventStream));
  await assert.rejects(client.discover(), /uncorrelated tool progress/);
});

test("validation bypasses cached resources and sees the raw result before redaction", async () => {
  const uri = "demo://records/42";
  let calls = 0;
  const client = fixture(({ id, params }, headers) => {
    assert.equal(params.uri, uri);
    assert.equal(headers.get("MCP-Name"), uri);
    return Response.json(reply(id, {
      contents: [{ uri, text: "private-credential #" + ++calls }],
      ttlMs: 60000,
      cacheScope: "private",
    }));
  });
  await client.readResource(uri);
  await client.readResource(uri);
  assert.equal(calls, 1);
  assert.equal(client.records.at(-1)?.cached, true);
  let raw: unknown;
  const fresh = await client.readResource(uri, {
    validateResult: (result) => { raw = result.contents; },
  });
  assert.equal(calls, 2);
  assert.deepEqual(raw, [{ uri, text: "private-credential #2" }]);
  assert.deepEqual(fresh.contents, [{ uri, text: "[REDACTED] #2" }]);
  assert.doesNotMatch(JSON.stringify(client.records), /private-credential/);
});

test("invalid metadata cannot populate a cache or reach a result callback", async () => {
  let calls = 0;
  const client = fixture(({ id }) => Response.json(reply(id, {
    ...discovery,
    ttlMs: 60000, cacheScope: "private",
    _meta: ++calls === 1 ? { traceparent: "invalid" } : discovery._meta,
  })));
  await assert.rejects(client.discover({
    validateResult: () => assert.fail("Invalid metadata reached the callback"),
  }), /metadata/);
  await client.discover();
  assert.equal(calls, 2);
});

test("catalog cursors remain opaque, prompt headers and completion references match their methods", async () => {
  const prompt = { name: "demo", arguments: [{ name: "topic" }] };
  const resource = { name: "item", uri: "demo://items/42" };
  const template = { name: "items", uriTemplate: "demo://items/{id}" };
  const ref = { type: "ref/resource" as const, uri: template.uriTemplate };
  const argument = { name: "id", value: "4" };
  const client = fixture(({ method, params, id }, headers) => {
    assert.equal(headers.get("MCP-Name"), method === "prompts/get" ? prompt.name : null);
    switch (method) {
      case "server/discover":
        return Response.json(reply(id, {
          ...discovery, capabilities: { prompts: {}, resources: {}, completions: {} },
        }));
      case "resources/list":
        if (params.cursor === undefined)
          return Response.json(reply(id, { resources: [], nextCursor: "orionis-123" }));
        assert.equal(params.cursor, "orionis-123");
        return Response.json(reply(id, { resources: [resource] }));
      case "resources/templates/list":
        return Response.json(reply(id, { resourceTemplates: [template] }));
      case "prompts/list":
        return Response.json(reply(id, { prompts: [prompt] }));
      case "prompts/get":
        assert.deepEqual(params.arguments, { topic: "🌟" });
        return Response.json(reply(id, { messages: [] }));
      case "completion/complete":
        assert.deepEqual(params.ref, ref);
        assert.deepEqual(params.argument, argument);
        return Response.json(reply(id, { completion: { values: ["42"], total: 1 } }));
      default: return assert.fail("Unexpected method: " + method);
    }
  });
  await client.discover();
  assert.deepEqual(await client.listResources(), [resource]);
  assert.deepEqual(await client.listResourceTemplates(), [template]);
  assert.deepEqual(await client.listPrompts(), [prompt]);
  await client.getPrompt(prompt.name, { topic: "🌟" });
  assert.deepEqual((await client.complete(ref, argument)).completion.values, ["42"]);
});

test("large catalog pages fail at the inspection limit before spreading arguments", async () => {
  const client = fixture(({ id }) => Response.json(reply(id, { resources: Array(150000).fill(0) })));
  await assert.rejects(client.listResources(), { kind: "protocol", message: /10,000 item/ });
});
