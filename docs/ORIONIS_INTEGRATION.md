# Connect an Orionis application

The Inspector connects directly to an Orionis Framework **1.24.0** HTTP endpoint using stateless MCP `2026-07-28`. A server registered only with `Mcp.local()` uses STDIO and has no browser URL.

## Find the endpoint

List the registered transports from the application directory.

```sh
uv run orionis mcp:list
```

Use the HTTP path shown in the list, including any route prefix. If there is no HTTP entry, check that the application loads `routes/ai.py` with `app.withRouting(ai="routes/ai.py")` and registers an HTTP endpoint. The official Slim MCP skeleton registers `Mcp.web("/mcp", ExampleServer)` there.

Use the running application's base URL or start a development server with `uv run orionis serve`. With the default Slim MCP address, enter `http://127.0.0.1:8000/mcp` in the Inspector. Opening this URL directly in a browser sends GET and can return HTTP 405. The Inspector sends POST.

## Allow the browser origin

The [hosted Inspector](https://inspector.orionis-framework.com/) sends the origin `https://inspector.orionis-framework.com`. Check the application's `.env` before connecting.

- The Orionis installer writes `CORS_ALLOW_ORIGINS="list:[]"` for applications with `config/mcp.py`. Replace this empty list to allow the Inspector. An empty list rejects every MCP request carrying an `Origin` header.
- A standalone Slim MCP checkout allows the hosted Inspector when the variable is unset. The framework's sample `config/mcp.py` also supplies this default. The underlying `McpConfig` defaults to an empty list.
- In the standard application, `config/mcp.py` and `config/http.py` both read `CORS_ALLOW_ORIGINS`. The MCP policy checks for one exact match before HTTP CORS handles preflight. A request without `Origin` skips the origin check. Authentication and authorization still apply.

The **Orionis server setup** panel generates settings for the current browser origin. For example, this configuration supports the hosted Inspector and a local preview running on port 4173.

```dotenv
CORS_ALLOW_ORIGINS="list:['https://inspector.orionis-framework.com', 'http://127.0.0.1:4173']"
CORS_ALLOW_METHODS="list:['POST']"
CORS_ALLOW_HEADERS="list:['*']"
CORS_EXPOSE_HEADERS="list:['WWW-Authenticate']"
```

Merge the settings with existing clients' requirements and keep only origins you trust. Use the exact scheme, host and nondefault port, without a path, wildcard or trailing slash. Restart Orionis after changing the configuration.

The wildcard **header** policy reflects the names requested by the browser. If the application already restricts headers, preserve that policy and add `Content-Type`, `MCP-Protocol-Version`, `MCP-Method` and `MCP-Name`. Include `Authorization` or custom authentication headers as needed. For tools using `x-mcp-header`, allow the actual mirrored names such as `Mcp-Param-account`.

Orionis handles OPTIONS automatically and normally returns 204 with the allowed origin, methods and headers. The POST response must also permit the origin. When diagnosing a failure, open **Connection diagnostics** and copy the generated PowerShell or macOS/Linux preflight command. It uses the header names from the failed request and omits authentication values. A successful preflight alone does not verify MCP discovery.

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

For an unmodified Slim MCP application, start with **No authentication**. A Bearer header can trigger the server's identity lookup even on a public route. If only a request with a token returns HTTP 500 and JSON-RPC `-32603`, check the Orionis logs for a missing identity model or token storage configuration before testing a protected route.

The server chooses the guard and requires authentication through its middleware. An operation may also check permissions or token abilities and may be omitted from the catalog for a particular identity. Discovery alone cannot establish authorization to call a tool. See [Orionis authentication for MCP](https://docs.orionis-framework.com/en/mcp/http-and-clients/#mcp-authentication) for the server-side setup.

## Inspect the connection

**Connect** runs `server/discover` to retrieve the supported protocol versions and capabilities. Separate requests load the advertised catalogs. **Request Inspector** shows the request, HTTP status, JSON-RPC response, accessible headers and timings.

Each POST uses `Content-Type: application/json` and `Accept: application/json, text/event-stream`. The Inspector supplies `MCP-Protocol-Version` and `MCP-Method` to match the JSON-RPC metadata and method. It adds `MCP-Name` for `tools/call`, `prompts/get` and `resources/read`. For resource reads the name is the URI. Keep those headers intact through proxies.

Try these operations manually with the standard Slim MCP catalog and **No authentication**.

1. Select **echo** and enter `{"message":"  Hello, Orionis!  "}` under **Arguments · JSON**. Choose **Execute tool**, review the destination and confirm. The returned text retains the spaces.
2. Open **guide**, keep `docs://example/guide` and choose **Execute request** to read the text resource.
3. Open **greeting**, enter `{"name":"Ada"}` and choose **Execute request**. The user message reads `Greet Ada in a friendly way.` Try `{"name":"Ada","style":"formal"}` to change the style.

Other servers may advertise templates, completion or subscriptions. Expand a resource template to a concrete URI before reading it. For completion, supply the prompt name or template URI, the argument name and its partial value. Other known arguments belong in the optional JSON object, for example `{"language":"es"}`. The client sends it as `context.arguments`. A subscription listens only for the selected filters accepted by the server.

## Interpret failures

| Observation | Meaning and next step |
| --- | --- |
| Fetch exposes no HTTP response | Inspect the browser network panel and server logs for TLS, network, redirect, local-network and CORS issues. |
| HTTP 400 with JSON-RPC `-32020` | Compare the MCP headers with the JSON-RPC body and check for missing, duplicate or modified headers. |
| HTTP 400 with JSON-RPC `-32022` | Check the supported protocol versions in the error data. The Inspector requests `2026-07-28`. |
| HTTP 400 with Bearer `invalid_request` | Check for duplicated Authorization headers, including headers added by a gateway. |
| HTTP 401 with Bearer `invalid_token` | Verify the access token and its expiration. Obtain a valid access token from the application. |
| HTTP 403 | Check the exact origin and route policy. A denied MCP operation may also carry JSON-RPC `-32602`. |
| HTTP 404 | Check the route. JSON-RPC `-32601` indicates an unsupported method. |
| HTTP 406 or 415 | Check the received `Accept` and `Content-Type` headers respectively. |
| HTTP 413 | Check the payload size against `MCP_MAX_REQUEST_SIZE`, `HTTP_MAX_BODY_SIZE` and proxy limits. |
| HTTP 503 | Check concurrent request limits and dependencies such as JWT storage. Active streams occupy MCP request slots until closed. |
| `isError: true` | The tool reported an execution failure. Review the arguments and response. |
| `resultType: "input_required"` | The operation needs another interaction. The Inspector masks the continuation state and never retries automatically. |

See [Protocol behavior](PROTOCOL.md) for limits and [Security](SECURITY.md) for the handling of credentials, evidence and exports.
