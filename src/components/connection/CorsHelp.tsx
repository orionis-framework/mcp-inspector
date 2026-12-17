import { useState } from "react";
import { useInspector } from "@/stores/inspector";
import { useI18n } from "@/i18n/react";
import { translateGenerated } from "@/i18n";
import type { RequestRecord } from "@/types/mcp";
import { TerminalDiagnostics } from "./TerminalDiagnostics";
import {
  requestAsCurl,
  requestAsPreflightCurl,
  requestAsPreflightPowerShell,
  preflightHeaderNames,
  downloadBlob,
  requestAsJson,
} from "@/core/reporting";
import { Button } from "@/components/ui/button";

function connectionAdvice(record: RequestRecord) {
  const { error, httpStatus } = record;
  if (httpStatus === undefined)
    return "The browser did not expose an HTTP response. DNS, TLS certificates, firewall restrictions, CORS, mixed content or redirects may prevent access. This does not prove a CORS problem, a 404 or an invalid MCP server. Use the terminal check below to gather evidence.";
  if (error?.kind === "authentication") {
    if (httpStatus === 401)
      return "For a protected Orionis route, check the configured guard and the access token's validity. Use Authentication to supply a single Bearer token. The Inspector cannot refresh an expired JWT.";
    if (httpStatus === 403)
      return error.code === -32602
        ? "Orionis returns this combination when an operation is denied. Check authorize(), the current user's permissions and the access token's abilities."
        : "Check the exact Inspector origin, endpoint middleware and gateway policy. HTTP 403 alone does not identify which check denied access.";
    return;
  }
  if (error?.code !== undefined)
    return "The server returned a JSON-RPC error for {method}. Review the method, parameters and response in the request inspector.";
  if (httpStatus === 404)
    return "A 404 means the requested route was not found on a responding server. A hostname that cannot be resolved is a DNS failure, not an HTTP 404.";
}

export function CorsHelp() {
  const { t, locale } = useI18n();
  const r = useInspector((state) => state.snapshot.records.at(-1));
  // Deliberately rejected credentials have their own probe result.
  if (!r?.error || r.error.kind === "cancelled" || r.authenticationProbe) return null;
  const rpcError = r.error.code !== undefined;
  const advice = connectionAdvice(r);
  return (
    <details className="cors-help" open key={r.id}>
      <summary>{t("Connection diagnostics")}</summary>
      <p role="status">
        <strong>{t(r.httpStatus === undefined ? "No accessible HTTP response" : "HTTP response received")}</strong>
        {r.httpStatus !== undefined && <code> — HTTP {r.httpStatus}</code>}
        {rpcError && <code> — JSON-RPC {r.error.code}</code>}
      </p>
      <p>{rpcError && r.error.kind === "protocol" ? r.error.message : translateGenerated(r.error.message, locale)}</p>
      {advice && <p>{t(advice, { method: r.method })}</p>}
      <details open={r.httpStatus === undefined}>
        <summary>{t("Review browser access and CORS")}</summary>
        <PreflightHelp record={r} />
      </details>
      <details>
        <summary>{t("Equivalent POST request")}</summary>
        <pre>{requestAsCurl(r)}</pre>
        <Button
          size="sm"
          variant="secondary"
          onClick={() =>
            downloadBlob(
              new Blob([requestAsJson(r)], { type: "application/json" }),
              "failed-request.json",
            )
          }
        >
          {t("Export request")}
        </Button>
      </details>
    </details>
  );
}

function PreflightHelp({ record }: { record: RequestRecord }) {
  const { t } = useI18n();
  const [copyStatus, setCopyStatus] = useState("");
  const origin = window.location.origin;
  if (!/^https?:\/\//.test(origin))
    return <p>{t("Open the Inspector over HTTP or HTTPS to check browser access.")}</p>;
  const names = preflightHeaderNames(record);
  const preflight = requestAsPreflightPowerShell(record, origin);
  return (
    <>
      <details>
        <summary>{t("Expected preflight headers")}</summary>
        <p>
          {t("Current inspector origin:")} <code>{origin}</code>.{" "}
          {t("The server policy must allow this exact origin.")}
        </p>
        <p>
          {t(
            "The browser automatically sends OPTIONS before POST because the request uses JSON and MCP headers. The preflight must return a 2xx status and allow the origin, POST and requested headers. Rejected OPTIONS or a missing Access-Control-Allow-Origin prevents the browser from sending POST. The POST response also needs Access-Control-Allow-Origin.",
          )}
        </p>
        <pre>
          {[
            "Access-Control-Allow-Origin: " + origin,
            "Access-Control-Allow-Methods: POST, OPTIONS",
            "Access-Control-Allow-Headers: " + names.join(", "),
            "Vary: Origin",
          ].join("\n")}
        </pre>
        <p>
          {t(
            "Illustrative MCP server configuration using this request's header names. OPTIONS must respond before requiring POST credentials. For tools, also allow their x-mcp-header mappings. Preflight details and unexposed headers are unavailable to this application.",
          )}
        </p>
      </details>
      <h4>{t("Check the preflight from a terminal")}</h4>
      <p>PowerShell</p>
      <pre>{preflight}</pre>
      <Button size="sm" variant="secondary" onClick={async () => {
        try {
          await navigator.clipboard.writeText(preflight);
          setCopyStatus("Command copied.");
        } catch {
          setCopyStatus("Copy failed. Select and copy the command manually.");
        }
      }}>{t("Copy PowerShell command")}</Button>
      {copyStatus && <p role="status">{t(copyStatus)}</p>}
      <details>
        <summary>{t("Command for macOS / Linux")}</summary>
        <pre>{requestAsPreflightCurl(record, origin)}</pre>
      </details>
      <p>
        {t(
          "Inspect that response's status and Access-Control-Allow-* headers. This command sends no credentials and executes no MCP operation. A successful POST with cURL does not confirm browser access: cURL does not enforce CORS.",
        )}
      </p>
      <TerminalDiagnostics origin={origin} requestedHeaders={names} />
    </>
  );
}
