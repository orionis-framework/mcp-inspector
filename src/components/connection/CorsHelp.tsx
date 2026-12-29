import { useState } from "react";
import { useInspector } from "@/stores/inspector";
import { useI18n } from "@/i18n/react";
import { translateGenerated } from "@/i18n";
import { MCP_VERSION, type RequestRecord } from "@/types/mcp";
import { connectionAdvice } from "@/core/connection/advice";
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
      {advice && <p>{t(advice, { method: r.method, version: MCP_VERSION })}</p>}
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
            "For cross-origin POST requests with JSON and MCP headers, the browser checks access with OPTIONS unless it has a cached preflight. Orionis normally returns 204 with the allowed origin and headers. The POST response must also allow this origin.",
          )}
        </p>
        <pre>
          {[
            "Access-Control-Allow-Origin: " + origin,
            "Access-Control-Allow-Methods: POST",
            "Access-Control-Allow-Headers: " + names.join(", "),
            "Vary: Origin",
          ].join("\n")}
        </pre>
        <p>
          {t(
            "These sample response headers use the names from this request. Let OPTIONS succeed without credentials. For tools with x-mcp-header mappings, also allow the corresponding MCP-Param-<alias> headers.",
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
          "Inspect the status and Access-Control-Allow-* headers. This command sends only header names for authorization and executes no MCP operation. cURL does not enforce browser CORS.",
        )}
      </p>
      <TerminalDiagnostics origin={origin} requestedHeaders={names} />
    </>
  );
}
