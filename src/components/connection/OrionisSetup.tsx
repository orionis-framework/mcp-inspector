import { useState } from "react";
import { Button } from "@/components/ui/button";
import { INSPECTOR_ORIGIN, orionisEnvironment } from "@/core/connection/orionis-setup";
import { useI18n } from "@/i18n/react";
import { mcpDocs } from "@/seo/content";
import { ORIONIS_VERSION } from "@/version";

export function OrionisSetup() {
  const { t, locale } = useI18n();
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const origin = typeof window === "undefined" ? INSPECTOR_ORIGIN : window.location.origin;
  const example = orionisEnvironment(origin);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(example);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  };

  return (
    <details className="connection-help orionis-setup">
      <summary>{t("Orionis server setup")}</summary>
      <p>
        {t("In Orionis {version}, run {list} in your application and use the HTTP endpoint registered with Mcp.web(). The browser cannot connect to a local STDIO handle.", { version: ORIONIS_VERSION, list: "uv run orionis mcp:list" })}
      </p>
      <p>
        {t("With the Slim MCP skeleton, run {command} and connect to {endpoint} at the default development address. Select echo and send a message to verify that the tool returns it unchanged.", { command: "uv run orionis serve", endpoint: "http://127.0.0.1:8000/mcp" })}
      </p>
      <h4>{t("Protected HTTP endpoints")}</h4>
      <p>
        {t("Check the destination before entering credentials. For a protected Orionis route, select Authentication → Bearer token and paste only the personal access token (token guard) or JWT access token (jwt guard) in Credential. The Inspector adds the Bearer prefix. Never enter a refresh token or put credentials in a URL.")}
      </p>
      <p>
        {t("Orionis authenticates each POST independently. Disconnect before changing credentials and reconnect to refresh the catalog. Operations can be hidden or denied by server policies even after discovery succeeds.")}
      </p>
      <a href={mcpDocs(locale) + "http-and-clients/#mcp-authentication"} target="_blank" rel="noreferrer">
        {t("Orionis MCP authentication and authorization")}
      </a>
      <h4>{t("Browser access and CORS")}</h4>
      <p>
        {t("The Orionis installer sets CORS_ALLOW_ORIGINS to list:[] for apps with config/mcp.py. Replace that empty list in .env to allow the Inspector. A standalone Slim MCP checkout trusts the hosted Inspector when the setting is absent. The core McpConfig defaults to an empty list.")}
      </p>
      <p>
        {t("If needed, merge these settings into the application's .env and restart Orionis. Preserve existing clients and allow only trusted origins.")}
      </p>
      <pre><code>{example}</code></pre>
      <Button type="button" size="sm" variant="secondary" onClick={() => void copy()}>
        {t("Copy .env example")}
      </Button>
      <span role="status" aria-live="polite">
        {copyState === "copied" && t("Environment example copied.")}
        {copyState === "failed" && t("Copy unavailable. Select and copy the example manually.")}
      </span>
      {origin !== INSPECTOR_ORIGIN && example.includes(`'${origin}'`) && (
        <p>{t("This example includes the public inspector and this preview's origin. Retain only the origins you use.")}</p>
      )}
      <p>
        {t("Orionis reflects the requested headers when CORS_ALLOW_HEADERS uses a wildcard. For a restricted list, permit Content-Type, MCP-Method, MCP-Protocol-Version, MCP-Name and any required Authorization, custom or Mcp-Param-* headers by their exact names.")}
      </p>
      <p>
        {t("In a standard application, config/mcp.py and config/http.py both read CORS_ALLOW_ORIGINS. MCP checks the exact origin before CORS handles OPTIONS. Include the scheme, host and any nondefault port, without a path, trailing slash or wildcard. Setting list:[] rejects every request with an Origin header at the MCP layer.")}
      </p>
      <p>
        {t("Orionis handles OPTIONS automatically. Allow POST. The Inspector sends no cookies and does not require CORS_ALLOW_CREDENTIALS. Exposing WWW-Authenticate lets it read Bearer challenges.")}
      </p>
      <h4>{t("What a successful preflight must include")}</h4>
      <p>
        {t("Check that OPTIONS returns 2xx and permits this origin and the requested headers. POST is a CORS-safelisted method. The POST response must also allow this origin.")}
      </p>
      <p>
        {t("CORS settings cannot fix an untrusted TLS certificate, an unresolved hostname or a firewall restriction. Compare the browser's network details with the credential-free terminal preflight and analyze its output in the connection diagnostics.")}
      </p>
      <a href={mcpDocs(locale) + "stdio-and-configuration/"} target="_blank" rel="noreferrer">
        {t("Orionis MCP configuration reference")}
      </a>
    </details>
  );
}
