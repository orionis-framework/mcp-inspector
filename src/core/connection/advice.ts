import type { RequestRecord } from "@/types/mcp";

/** Distinguish protocol failures from transport and endpoint policy errors. */
export function connectionAdvice({ error, httpStatus }: Pick<RequestRecord, "error" | "httpStatus">) {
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
  if (httpStatus === 400 && error?.code === -32020)
    return "Orionis detected a missing or mismatched MCP header. Compare the request body with MCP-Protocol-Version, MCP-Method, MCP-Name and any MCP-Param-<alias> headers. Check whether a proxy changed them.";
  if (httpStatus === 400 && error?.code === -32022)
    return "The endpoint rejected MCP {version}. Check the supported versions in the JSON-RPC error and verify that this URL serves the expected Orionis application.";
  if (httpStatus === 404 && error?.code === -32601)
    return "The MCP server does not support {method}. Check the protocol revision and advertised capabilities.";
  if (httpStatus === 406)
    return "Orionis requires Accept to include both application/json and text/event-stream. Check the headers received by the server.";
  if (httpStatus === 413)
    return "Check the payload size against MCP_MAX_REQUEST_SIZE, HTTP_MAX_BODY_SIZE and any proxy limits.";
  if (httpStatus === 415)
    return "Orionis expects one Content-Type header with the media type application/json. Check for missing or duplicate headers.";
  if (httpStatus === 503)
    return "Check the server logs for unavailable dependencies or exhausted request capacity. Active MCP streams occupy slots until closed.";
  if (error?.code !== undefined)
    return "The server returned a JSON-RPC error for {method}. Review the method, parameters and response in the request inspector.";
  if (httpStatus === 404)
    return "A 404 means the requested route was not found on a responding server. A hostname that cannot be resolved is a DNS failure, not an HTTP 404.";
}
