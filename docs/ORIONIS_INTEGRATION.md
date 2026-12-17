# Connect an Orionis application

The Inspector connects directly to an existing Orionis Framework 1.16.0 HTTP endpoint. The browser speaks MCP `2026-07-28`. A server registered only with `Mcp.local()` uses STDIO and has no browser URL.

## Find the endpoint

In the application directory, run:

```sh
uv run orionis mcp:list
```

Choose the HTTP route shown in the list. If the application is already running, use its existing base URL. Otherwise run `uv run orionis serve`. The official Slim MCP skeleton registers `Mcp.web("/mcp", ExampleServer)` in `routes/ai.py`. At the default address, enter `http://127.0.0.1:8000/mcp` in the Inspector. Use the actual scheme, port and path of your deployment.

## Allow the browser origin

The [hosted Inspector](https://inspector.orionis-framework.com/) sends the origin `https://inspector.orionis-framework.com`. The standard Slim MCP skeleton allows it by default. The core MCP configuration starts with an empty allowlist. In a standard application both `config/mcp.py` and `config/http.py` read `CORS_ALLOW_ORIGINS`. The MCP policy checks the exact origin before HTTP CORS processes preflight.

If you also run a local Inspector, merge its printed origin into the existing application's configuration. For example, if the local preview runs on port 4173:

```dotenv
CORS_ALLOW_ORIGINS="list:['https://inspector.orionis-framework.com', 'http://127.0.0.1:4173']"
CORS_ALLOW_METHODS="list:['POST']"
CORS_ALLOW_HEADERS="list:['Content-Type', 'Accept', 'Authorization', 'MCP-Protocol-Version', 'MCP-Method', 'MCP-Name']"
CORS_EXPOSE_HEADERS="list:['WWW-Authenticate']"
```

Keep any other required entries. Include each custom authentication header and the `Mcp-Param-<alias>` fields used by your tools. The standard wildcard **header** policy also supports these fields. The MCP **origin** allowlist requires explicit HTTP(S) origins without trailing slashes. The middleware handles OPTIONS automatically. Restart Orionis after changing configuration.

Exposing `WWW-Authenticate` lets the Inspector explain a Bearer challenge. It does not grant access. If the browser hides that header or the entire response, the Inspector cannot infer the server's exact decision.

## Supply credentials

In **Auth**, choose the mode for the route before selecting **Connect**.

| Orionis route | Inspector setting |
| --- | --- |
| Public route | Choose **No authentication**. |
| Personal access token with the `token` guard | Choose **Bearer token** and paste the personal access token. |
| JWT with the `jwt` guard | Choose **Bearer token** and paste the current access JWT. Never enter a refresh token. |
| Application-specific API key | Choose **API key header** and enter the exact header name and value required by that application. |

Enter only the token value. The Inspector adds `Authorization: Bearer …` to each POST. Do not duplicate it under **Additional headers**. Disconnect before changing an active credential. The Inspector does not send cookies, issue access tokens or renew expired credentials.

The server chooses the guard and requires authentication through its middleware. An operation may also check permissions or token abilities and may be omitted from the catalog for a particular identity. Discovery alone cannot establish authorization to call a tool. See [Orionis authentication for MCP](https://docs.orionis-framework.com/en/mcp/http-and-clients/#mcp-authentication) for the server-side setup.

## Inspect the connection

**Connect** runs `server/discover` followed by advertised catalog operations. A successful response lists the server's supported protocol versions, capabilities and available components. **Request Inspector** shows the request, HTTP status, JSON-RPC response, accessible headers and timings.

With the standard Slim MCP catalog, try these operations manually:

1. Select **echo** and enter `{"message":"  Hello, Orionis!  "}`. Choose **Execute tool**, review the destination and confirm. The returned text retains the spaces.
2. Open **guide**, keep `docs://example/guide` and choose **Execute request** to read the text resource.
3. Open **greeting**, enter `{"name":"Ada"}` and choose **Execute request**. The prompt uses the default style `friendly`. Add `"style":"formal"` to choose a different style.

Other servers may advertise templates, completion or subscriptions. Expand a resource template to a concrete URI before reading it. For completion, supply the prompt name or template URI, the argument name and its partial value. Other known arguments belong in the optional JSON object, for example `{"language":"es"}`. The client sends it as `context.arguments`. A subscription listens only for the selected filters accepted by the server.

## Interpret failures

| Observation | Meaning and next step |
| --- | --- |
| Fetch exposes no HTTP response | Inspect the browser network panel and server logs for TLS, network, redirect, local-network and CORS issues. |
| HTTP 400 with Bearer `invalid_request` | Check for duplicated Authorization headers, including headers added by a gateway. |
| HTTP 401 with Bearer `invalid_token` | Verify the access token and its expiration. Obtain a valid access token from the application. |
| HTTP 403 | Check the exact origin and route policy. A denied MCP operation may also carry JSON-RPC `-32602`. |
| HTTP 404 | Check the route. JSON-RPC `-32601` indicates an unsupported method. |
| HTTP 503 | Inspect the service and its dependencies. Orionis can return this status when JWT storage is unavailable. |
| `isError: true` | The tool reported an execution failure. Review the arguments and response. |
| `resultType: "input_required"` | The operation needs another interaction. The Inspector masks the continuation state and never retries automatically. |

See [Protocol behavior](PROTOCOL.md) for limits and [Security](SECURITY.md) for the handling of credentials, evidence and exports.
