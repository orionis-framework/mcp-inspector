<p align="center">
  <a href="https://inspector.orionis-framework.com/">
    <img src="https://raw.githubusercontent.com/orionis-framework/.github/main/profile/assets/orionis.jpg" width="100%" alt="Orionis Framework — Cosmo reaches for a shooting star" />
  </a>
</p>

<p align="center">
  <a id="orionis-mcp-inspector--validator"></a>
  <strong>Orionis MCP Inspector &amp; Validator</strong><br />
  Explore an MCP server, test its schemas and inspect each JSON-RPC exchange in your browser.
</p>

<p align="center">
  <a href="https://inspector.orionis-framework.com/"><strong>Open Inspector</strong></a> &nbsp;&nbsp;
  <a href="https://inspector.orionis-framework.com/es/"><strong>En español</strong></a> &nbsp;&nbsp;
  <a href="#connect-a-server"><strong>Get started</strong></a> &nbsp;&nbsp;
  <a href="docs/ORIONIS_INTEGRATION.md"><strong>Orionis setup</strong></a> &nbsp;&nbsp;
  <a href="#local-development"><strong>Run locally</strong></a> &nbsp;&nbsp;
  <a href="docs/SECURITY.md"><strong>Security</strong></a>
</p>

<p align="center">
  <a href="package.json"><img src="https://img.shields.io/github/package-json/v/orionis-framework/mcp-inspector?label=Inspector&amp;style=flat-square&amp;labelColor=152746&amp;color=007b91" alt="MCP Inspector version" /></a>
  <a href="docs/PROTOCOL.md"><img src="https://img.shields.io/badge/MCP-2026--07--28-26659a?style=flat-square&amp;labelColor=152746" alt="MCP 2026-07-28 over stateless HTTP" /></a>
  <a href="https://github.com/orionis-framework/mcp-inspector/actions/workflows/deploy.yml"><img src="https://img.shields.io/github/actions/workflow/status/orionis-framework/mcp-inspector/deploy.yml?branch=master&amp;label=Pages&amp;style=flat-square&amp;labelColor=152746" alt="Tests and GitHub Pages deployment on master" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-ffce54?style=flat-square&amp;labelColor=152746" alt="MIT license" /></a>
</p>

## Connect a server

Open the Inspector in [English](https://inspector.orionis-framework.com/) or [Spanish](https://inspector.orionis-framework.com/es/). Your browser sends requests directly to the endpoint you choose. GitHub Pages serves the static app. No installation or MCP relay is required.

1. Enter the full URL of a **stateless HTTP** endpoint that supports MCP `2026-07-28`. Use HTTPS for remote servers and allow the [Inspector origin](#cors-and-browser-limits) on your server.
2. Open **Auth**. Choose **No authentication** for a public endpoint. For a protected endpoint, enter the API key and header name or paste the access token without the `Bearer` prefix.
3. Select **Connect**. Open **Request Inspector** to see the `server/discover` POST, the response and the capabilities the server advertises.
4. Select **Run All Safe Tests** to check the advertised catalogs, schemas and timings. This run never calls tools or reads resource contents.

The Inspector does not support STDIO or the legacy `initialize` handshake. For Orionis, follow the [HTTP setup guide](docs/ORIONIS_INTEGRATION.md).

[Inspect an HTTP server](https://docs.orionis-framework.com/en/mcp/testing/#inspect-an-http-server-in-the-browser) · [Inspeccionar un servidor HTTP](https://docs.orionis-framework.com/es/mcp/testing/#inspeccionar-un-servidor-http-desde-el-navegador)

## Try the Slim MCP example

From an existing Orionis application, list the registered transports and find the HTTP route, including any prefix.

```bash
uv run orionis mcp:list
```

Check [the application's origin settings](#orionis-environment-variables) and start the server with `uv run orionis serve` if needed. The Slim MCP starter normally serves `http://127.0.0.1:8000/mcp`. Opening that URL in a browser tab sends a GET and can return `405` even when the MCP POST works.

Once connected to the standard Slim MCP example, select **echo** and enter this object under **Arguments · JSON**.

```json
{
  "message": "  Hello, Orionis!  "
}
```

Choose **Execute tool**, review the destination and arguments, then confirm. The returned text preserves the spaces around the greeting. In **Request Inspector**, compare the `tools/call` request with the response.

To read a resource, open **guide** and choose **Execute request** with `docs://example/guide`. To retrieve a prompt, select **greeting** and send `{"name":"Ada"}`. The result reads `Greet Ada in a friendly way.`

> [!IMPORTANT]
> Tool calls can change real data. Review each call even when a tool describes itself as read-only. Cancelling the browser request cannot undo work the server has already performed.

## Workspace

<p align="center">
  <a href="https://inspector.orionis-framework.com/">
    <img src="public/images/orionis-mcp-inspector.png" width="100%" alt="Orionis MCP Inspector with a server overview, discovery response and tools for exploring and validating MCP servers" />
  </a>
</p>

| What you want to do | Where to look |
| :--- | :--- |
| **Explore a server** · Browse tools, prompts, resources and templates. | Explorer |
| **Try an operation** · Fill in the schema-driven form or edit JSON. | Inspector |
| **Trace a request** · Compare headers, JSON-RPC bodies, events and timings. Copy sanitized JSON, cURL or Fetch examples. | Request Inspector |
| **Investigate a finding** · Review evidence, recommendations and source references. | Diagnostics |
| **Share results** · Download a JSON, HTML or PDF report with checks and coverage. | Reports |

Credentials and history stay in memory for the current session. The Inspector redacts known credentials and common sensitive keys. Review reports and copied requests for private business data before sharing them. See [how the Inspector handles sensitive data](docs/SECURITY.md).

### Open a server from a link

Use `?mcp=` to prefill the endpoint. Review or edit the address, then choose **Connect**. Opening the link alone sends no MCP request.

```js
const endpoint = "https://example.com/mcp";
const link = "https://inspector.orionis-framework.com/?mcp=" + encodeURIComponent(endpoint);
```

Use `/es/?mcp=` for Spanish. Encode the entire endpoint once, including its own query string. **Keep secrets out of links.** URLs can appear in browser history and hosting logs. Ordinary visits load Google Analytics. Visits containing `mcp` skip analytics, even for an empty or invalid value.

<details>
<summary><strong>Endpoint validation and language switching</strong></summary>

The first `mcp` value wins. The Inspector accepts absolute HTTP(S) URLs without embedded credentials or fragments. Empty or invalid values leave the field editable. Without the parameter, you start with an empty field. Reloading the link restores the original address. The page sends no referrer.

### Languages

The root page opens in English and `/es/` opens in Spanish. Switching language updates the URL and metadata while keeping the active connection, arguments and results. Reloading clears session data. Server descriptions, errors and payloads keep their original language.

The interface, diagnostics and HTML/PDF reports use the selected language. JSON exports retain canonical status values and record the language. PDF uses JSON escapes for Unicode evidence, while JSON and HTML preserve Unicode text.

[Translations](src/i18n/) ship with the app. Monaco uses its local Spanish catalog in the same-origin `editor.html` document. Some JSON worker diagnostics remain in English.

</details>

## Scoring and coverage

Read **score** and **coverage** together. A score of 100 with 60% coverage means the evaluated checks passed and 40% of applicable checks still lack evidence. A numeric score requires successful discovery and at least one evaluated server check.

| Result | Interpretation |
| :--- | :--- |
| **Score** | Excellent (90–100), Needs Improvement (75–89) or Critical (0–74). |
| **Coverage** | Evaluated checks divided by applicable checks. Blocked and untested checks lower coverage. |
| **Readiness** | A failed eligible check gives `Not Ready`. Incomplete evidence can give `Not Verified` even with a high score. |

<details>
<summary><strong>Weights, warnings and evidence limits</strong></summary>

The [scoring implementation](src/core/validation/score.ts) weights Protocol Compliance (30%), Tools &amp; Schemas (25%), Security (20%), Performance (15%) and AI Readiness (10%). Only evaluated categories contribute to the weighted average. A warning earns half credit. `Not Applicable` checks are excluded. AI Readiness findings are heuristics.

If Fetch exposes no response, server evidence coverage is 0% and the score is `Not Verified`. Client configuration, an HTTPS address or an authentication challenge alone cannot establish server quality. A manual disconnect retains verified evidence. A failed fresh inspection cannot reuse a previous score.

Without failures, readiness still needs complete coverage and evidence for protocol and security. Warnings yield `Ready with Warnings`, otherwise the result is `Ready`. Browser measurements include network and parsing time. Browser tests cannot establish every authorization decision, infrastructure control, rollback or session boundary.

</details>

## CORS and browser limits

Allow the exact origin `https://inspector.orionis-framework.com` on the MCP server. For a local Inspector, use the origin printed by Vite, including its port. The browser may require permission to access loopback or private networks and may block mixed content.

### Orionis environment variables

Open **Orionis server setup** to generate settings for the current origin. In your application's `.env`, check for `CORS_ALLOW_ORIGINS="list:[]"`. The installer can set this value, which overrides the Slim MCP fallback and rejects browser origins.

The example below allows the hosted Inspector with a Bearer token. Merge it with the origins, methods and headers your application needs, then restart Orionis.

```dotenv
CORS_ALLOW_ORIGINS="list:['https://inspector.orionis-framework.com']"
CORS_ALLOW_METHODS="list:['POST']"
CORS_ALLOW_HEADERS="list:['Content-Type','MCP-Protocol-Version','MCP-Method','MCP-Name','Authorization']"
CORS_EXPOSE_HEADERS="list:['WWW-Authenticate']"
```

For API keys and `x-mcp-header` parameters, add the header names your server uses, such as `X-API-Key` or `Mcp-Param-account`. Keep credential values out of these lists. The setup panel uses a wildcard for request headers. The example above lists them explicitly. See [Connect an Orionis application](docs/ORIONIS_INTEGRATION.md) for local preview settings.

<details>
<summary><strong>Origin checks, preflight and response headers</strong></summary>

In a standard Orionis application, `config/mcp.py` checks the request origin and `config/http.py` configures HTTP CORS. Both read `CORS_ALLOW_ORIGINS`. The underlying `McpConfig` defaults to an empty list. Use explicit origins without a path, a trailing slash or a wildcard. Changing only the MCP fallback leaves the HTTP configuration unchanged.

The standard pipeline handles OPTIONS automatically. The preflight must allow the origin and requested non-safelisted headers. The POST response must also allow the origin. The Inspector omits cookies, rejects redirects and uses no CORS proxy. It cannot override forbidden browser headers or read unexposed response headers.

An example response policy for a server that accepts `X-API-Key` is shown below.

```http
Access-Control-Allow-Origin: https://inspector.orionis-framework.com
Vary: Origin
Access-Control-Allow-Methods: POST
Access-Control-Allow-Headers: Content-Type, Accept, Authorization, MCP-Protocol-Version, MCP-Method, MCP-Name, X-API-Key
Access-Control-Expose-Headers: WWW-Authenticate, Retry-After, Server-Timing
```

The Inspector adds the Bearer prefix, so avoid repeating `Authorization` in additional headers. It does not issue or renew credentials. A successful discovery request does not grant permission to execute a tool.

[Browser preflights](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS) · [Orionis HTTP and clients](https://docs.orionis-framework.com/en/mcp/http-and-clients/)

</details>

### Distinguishing connection failures

| Observation | Next step |
| :--- | :--- |
| Fetch exposes no response | Compare browser network details with server logs. Check DNS, TLS, network policy, redirects, mixed content and CORS. |
| HTTP `404` | Check the full route and prefix. An Orionis JSON-RPC `-32601` means the method is unsupported. |
| HTTP `200` with HTML | Check that the URL points to the MCP route and returns a valid JSON-RPC response. |
| HTTP `401` or `403` | Check the origin, credential type and route permissions. Inspect `WWW-Authenticate` when exposed. |

**Connection diagnostics** provides a credential-free preflight command. Its output is analyzed locally. cURL does not enforce browser CORS. A certificate-trust error such as `SEC_E_UNTRUSTED_ROOT` calls for checking the certificate chain. Ask the network administrator about explicit web-filter block pages. Keep TLS verification enabled.

[More error codes and remedies](docs/ORIONIS_INTEGRATION.md#interpret-failures)

## Protocol support

Inspector [1.3.0](package.json) targets [Orionis Framework 1.24.0](src/version.ts) and stateless [MCP 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28). Each operation sends one POST with its own metadata. The client accepts JSON and Fetch-readable server-sent events.

[Protocol notes](docs/PROTOCOL.md) · [HTTP transport](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) · [Advanced workflows](https://docs.orionis-framework.com/en/mcp/advanced-workflows/)

<details>
<summary><strong>Operations, validation and compatibility limits</strong></summary>

Discovery controls which operations are available. The [method mapping](docs/PROTOCOL.md#method-mapping) covers tools, resources, templates, prompts, completion and subscriptions. Missing optional capabilities alone do not signal a protocol failure.

The [HTTP client](src/core/mcp/client.ts) validates JSON-RPC response IDs and handles timeouts, cancellation, bounded pagination and in-memory caching. Requests include `MCP-Protocol-Version`, `MCP-Method` and `params._meta`. Tool calls, resource reads and prompt retrieval also use `MCP-Name`. The client mirrors supported `x-mcp-header` fields within browser limits. It sends no `initialize`, `notifications/initialized` or `Mcp-Session-Id`.

- **Schemas** · The [validator](src/core/validation/schema.ts) supports JSON Schema 2020-12 and draft-07. Remote references are never fetched. Unavailable references and browser inspection limits can yield `Not Tested`. Output validation uses the raw response before redaction.
- **Interactions** · Results marked `input_required` remain incomplete, including request-state-only continuations. The Inspector never replays them automatically. Required prompt arguments can be empty strings when the server permits them.
- **Subscriptions** · Notifications are checked against the filters the server acknowledged, which can be narrower than the requested filters.
- **Extensions** · The client does not negotiate elicitation, tasks or MCP Apps. Server content is treated as untrusted data.

</details>

## Hermes configuration

The Inspector can generate YAML for `~/.hermes/config.yaml`. Replace the example URL with an endpoint reachable from Hermes and configure authentication locally. Generated files omit credentials.

```yaml
mcp_servers:
  ORIONIS_MCP:
    url: "https://your-server.example/mcp"
    protocol: stateless
    supports_parallel_tool_calls: false
```

Use a Hermes release that supports MCP `2026-07-28` and run `/reload-mcp` after editing the configuration. Keep parallel tool calls disabled until you understand their effects.

[Hermes configuration reference](https://github.com/NousResearch/hermes-agent/blob/main/apps/docs/content/en/reference/mcp-config-reference.md) · [Orionis client guide](https://docs.orionis-framework.com/en/mcp/http-and-clients/)

## Local development

Use Node.js 24 and [pnpm](https://pnpm.io/installation) 11.25.0 to match the [Pages workflow](.github/workflows/deploy.yml).

```bash
git clone https://github.com/orionis-framework/mcp-inspector.git
cd mcp-inspector
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed by Vite. Test both `/` and `/es/`, then run the offline regression suite and preview the production build.

```bash
pnpm lint
pnpm test
pnpm build
pnpm preview
```

Use `pnpm typecheck` for a standalone TypeScript check and `pnpm audit` to review dependencies. The build runs TypeScript, Vite and [static artifact verification](scripts/verify-build.mjs). Commit `pnpm-lock.yaml` when dependencies change.

<details>
<summary><strong>Project layout, translations and public assets</strong></summary>

### Architecture and maintenance

| Area | Source |
| :--- | :--- |
| HTTP transport, origin setup and diagnostics | [MCP client](src/core/mcp/) · [Connection](src/core/connection/) |
| Safe tests, scoring and local exports | [Test runner](src/core/testing/) · [Validation](src/core/validation/) · [Reporting](src/core/reporting/) |
| React workspace, session state and redaction | [Components](src/components/) · [Stores](src/stores/) · [Utilities](src/utils/) |
| Language switching and JSON editing | [Translations](src/i18n/) · [Monaco](src/editor/) |

Keep MCP calls in the browser HTTP client. Reports use local downloads. The editor, charts and PDF library load on demand. Never put private API keys in [public `VITE_*` values](https://vite.dev/guide/env-and-mode).

### Visual identity

The [theme](src/styles/index.css) uses Orionis blue, navy and gold. [Font declarations](src/styles/fonts.css) load Titillium Web and JetBrains Mono from [local files](public/fonts/) alongside their licenses. Preserve the [official logo](public/favicon.svg). The code license does not grant trademark rights.

### Search and sharing

[Shared product copy](src/seo/) and the [build script](scripts/seo.ts) generate English and Spanish HTML, canonical URLs, language alternatives, structured data and social previews. The [social image](public/images/orionis-mcp-inspector.png) is 1672 × 941 pixels. Endpoint details, credentials and server data stay out of the page metadata.

The [sitemap](https://inspector.orionis-framework.com/sitemap.xml) lists the two public pages. The internal editor is marked `noindex` and remains crawlable under [robots.txt](https://inspector.orionis-framework.com/robots.txt).

</details>

<details>
<summary><strong>GitHub Pages and custom domain setup</strong></summary>

### Deploy to GitHub Pages

1. In **Settings → Pages**, choose **GitHub Actions** and configure `inspector.orionis-framework.com` as the custom domain.
2. Point the `inspector` DNS CNAME to `orionis-framework.github.io`. Verify domain ownership where applicable and enable **Enforce HTTPS** once the certificate is available.
3. Push to `master` or run **Validate and deploy GitHub Pages** manually on that branch. Pull requests run validation only. Deployment checks the configured Pages URL and publishes only `dist/`.
4. Reload both language URLs and verify the certificate, assets and connection to an authorized endpoint.

Vite targets the domain root with `base: '/'`. Both entry pages work without rewrites. The build copies [public/CNAME](public/CNAME) to `dist/CNAME`. Configure the custom domain in GitHub Pages separately.

[Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) · [Custom domains](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) · [HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https)

</details>

## Repositories

- **Core and starters** · [Framework](https://github.com/orionis-framework/framework) · [Installer](https://github.com/orionis-framework/installer) · [Application templates](https://github.com/orionis-framework/skeleton)
- **Client tools** · [Vite plugin](https://github.com/orionis-framework/plugin-vite) · [Realtime client](https://github.com/orionis-framework/realtime-client) · [MCP Inspector](https://github.com/orionis-framework/mcp-inspector)
- **Documentation and web** · [Guides](https://github.com/orionis-framework/docs) · [Website](https://github.com/orionis-framework/web)

## Contributing

<a href="https://orionis-framework.com/en/cosmo/"><img align="right" width="78" src="https://raw.githubusercontent.com/orionis-framework/.github/main/profile/assets/cosmo-wave.webp" alt="Meet Cosmo, the Orionis mascot" /></a>

Open a pull request against `master`. Keep both languages in sync and add [regression tests](tests/) for changes to protocol handling. Keep private traces, screenshots and generated reports out of the repository.

Share an idea in [Discussions](https://github.com/orgs/orionis-framework/discussions) or [report an Inspector issue](https://github.com/orionis-framework/mcp-inspector/issues) with your browser, Inspector version and sanitized steps to reproduce it.

[Contribution guide](https://docs.orionis-framework.com/en/contribute/guide/) · [Guía de contribución](https://docs.orionis-framework.com/es/contribute/guide/) · [Sponsor Orionis](https://github.com/sponsors/rmunate)

---

<p align="center">
  Maintained by the <a href="https://github.com/orionis-framework">Orionis team</a> and <a href="https://github.com/orionis-framework/mcp-inspector/graphs/contributors">MCP Inspector contributors</a><br />
  Released under the <a href="LICENSE">MIT license</a>.
</p>
