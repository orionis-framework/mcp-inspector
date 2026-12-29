import assert from "node:assert/strict";
import { test } from "node:test";
import { exportReportJson } from "@/core/reporting";
import { useInspector } from "@/stores/inspector";
import { MCP_VERSION, type RpcRequest } from "@/types/mcp";
import { APP_VERSION } from "@/version";

test("disconnect retains a cancelled subscription without credentials or late writes", async (t) => {
  const workspace = useInspector.getState();
  t.after(() => workspace.disconnect());
  const methods: string[] = [];
  let notify!: () => void;
  const acknowledged = new Promise<void>((resolve) => { notify = resolve; });
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    const { id, method, params } = JSON.parse(String(init.body)) as RpcRequest;
    methods.push(method);
    const headers = new Headers(init.headers);
    assert.equal(headers.get("MCP-Method"), method);
    assert.equal(headers.get("MCP-Protocol-Version"), MCP_VERSION);
    assert.equal(headers.get("X-API-Key"), "sample-credential");
    assert.equal(init.credentials, "omit");
    assert.equal(init.redirect, "error");
    assert.deepEqual(params._meta, {
      "io.modelcontextprotocol/protocolVersion": MCP_VERSION,
      "io.modelcontextprotocol/clientCapabilities": {},
      "io.modelcontextprotocol/clientInfo": { name: "orionis-mcp-inspector", version: APP_VERSION },
    });
    if (method === "subscriptions/listen") {
      const event = {
        jsonrpc: "2.0",
        method: "notifications/subscriptions/acknowledged",
        params: {
          _meta: { "io.modelcontextprotocol/subscriptionId": id },
          notifications: { toolsListChanged: true },
        },
      };
      return new Response(new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(event)}\n\n`));
        },
      }), { headers: { "Content-Type": "text/event-stream" } });
    }
    const result = method === "server/discover"
      ? { supportedVersions: [MCP_VERSION], capabilities: { tools: { listChanged: true } } }
      : { tools: [] };
    return Response.json({ jsonrpc: "2.0", id, result: {
      ...result, resultType: "complete", ttlMs: 0, cacheScope: "private",
      _meta: { "io.modelcontextprotocol/serverInfo": { name: "Demo", version: "1.0.0" } },
    } });
  });

  workspace.setEndpoint("https://example.test/mcp?region=sample-query");
  await workspace.connect({ "X-API-Key": "sample-credential" }, 1000);
  const { client, connected } = useInspector.getState();
  assert.ok(connected && client);
  assert.deepEqual(methods, ["server/discover", "tools/list"]);
  const pending = client.listen({ toolsListChanged: true }, {
    onEvent: notify, timeoutMs: 2000,
  });
  await Promise.race([acknowledged, pending]);
  workspace.disconnect();
  await assert.rejects(pending, { kind: "cancelled" });

  const state = useInspector.getState();
  assert.equal(state.connected, false);
  assert.equal(state.client, undefined);
  assert.equal(state.endpoint, "https://example.test/mcp");
  const history = state.snapshot.records;
  assert.equal(history.length, 3);
  assert.equal(history[0].error, undefined);
  assert.equal(history[2].error?.kind, "cancelled");
  assert.equal(history[2].events.length, 1);
  assert.ok(history[2].bytes > 0);
  const report = exportReportJson({ endpoint: state.endpoint, history });
  assert.doesNotMatch(report, /sample-query|sample-credential/);
  assert.doesNotMatch(JSON.stringify(state), /sample-query|sample-credential/);
  assert.equal(JSON.parse(report).history[2].events[0].data.params._meta[
    "io.modelcontextprotocol/subscriptionId"
  ], history[2].id);
});
