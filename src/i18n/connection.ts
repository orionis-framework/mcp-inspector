export const connectionEs: Record<string, string> = {
  "The mcp query parameter is empty. Enter an MCP endpoint to connect.":
    "El parámetro mcp está vacío. Introduce un endpoint MCP para conectar.",
  "MCP endpoint loaded from the link. Review it, then select Connect.":
    "Endpoint MCP cargado desde el enlace. Revísalo y selecciona Conectar.",
  "The mcp query parameter is invalid. Use a complete HTTP or HTTPS URL without credentials or a fragment.":
    "El parámetro mcp no es válido. Usa una URL HTTP o HTTPS completa, sin credenciales ni fragmentos.",
  "HTTP 400: invalid_request (Bearer). Send exactly one Authorization header.":
    "HTTP 400: el servidor rechazó la solicitud Bearer (invalid_request). Envía una sola cabecera Authorization.",
  "HTTP 401: invalid_token (Bearer). Check the access token and its expiration.":
    "HTTP 401: el servidor rechazó el token Bearer (invalid_token). Comprueba su validez y fecha de expiración.",
  "Duplicate authentication header names are not allowed":
    "No se permiten nombres de cabeceras de autenticación duplicados",
  "Invalid or uncorrelated tool progress notification":
    "La notificación de progreso de la herramienta no es válida o no corresponde a esta solicitud",
  "Tool names must match [A-Za-z0-9_.-]{1,128} and inputSchema must declare type object":
    "Los nombres de herramientas deben cumplir [A-Za-z0-9_.-]{1,128} y el tipo de inputSchema debe ser object",
  "HTTP 404: endpoint path not found. An HTTP service responded; check the MCP URL and route.":
    "HTTP 404: no se encontró la ruta del endpoint. Un servicio HTTP respondió; revisa la URL y la ruta MCP.",
  "HTTP 410: this endpoint is no longer available. Check the current MCP URL.":
    "HTTP 410: este endpoint ya no está disponible. Revisa la URL MCP actual.",
  "HTTP 405: this endpoint does not allow POST. Check the MCP route and transport.":
    "HTTP 405: este endpoint no permite POST. Revisa la ruta y el transporte MCP.",
  "HTTP {status}: the server or gateway failed to handle the request. MCP validity could not be verified.":
    "HTTP {status}: el servidor o gateway no pudo procesar la solicitud. No se pudo verificar la validez del MCP.",
  "HTTP {status}: the endpoint rejected the request. Inspect the response and endpoint configuration.":
    "HTTP {status}: el endpoint rechazó la solicitud. Revisa la respuesta y la configuración del endpoint.",
  "HTTP {status}: the response contains a FortiGuard network restriction page. Ask the network administrator to review access to this endpoint; MCP validity could not be verified.":
    "HTTP {status}: la respuesta contiene una página de restricción de red de FortiGuard. Solicita al administrador de red que revise el acceso a este endpoint; no se pudo verificar la validez del MCP.",
  "HTTP {status}: not a valid MCP response. Expected application/json or text/event-stream; received {contentType}.":
    "HTTP {status}: la respuesta no es MCP válida. Se esperaba application/json o text/event-stream; se recibió {contentType}.",
  "Not a valid MCP response: the response body is not valid JSON.":
    "La respuesta no es MCP válida: el cuerpo no es JSON válido.",
  "Not a valid MCP response: expected a JSON-RPC 2.0 envelope with one result or error.":
    "La respuesta no es MCP válida: se esperaba un mensaje JSON-RPC 2.0 con un único resultado o error.",
  "Not a valid MCP discovery response: supportedVersions and capabilities are required.":
    "La respuesta de descubrimiento MCP no es válida: se requieren supportedVersions y capabilities.",
  "No accessible HTTP response. The browser cannot distinguish DNS, TLS certificate, firewall, CORS, mixed content or redirect failures. Check the browser network panel or analyze terminal output; MCP validity and endpoint existence are unverified.":
    "No se pudo obtener una respuesta HTTP. El navegador no puede distinguir fallos de DNS, certificado TLS, firewall, CORS, contenido mixto o redirecciones. Revisa el panel de red del navegador o analiza la salida de terminal; no se verificaron la validez del MCP ni la existencia del endpoint.",
  "HTTP {status}: the connection was interrupted while reading the response. MCP validity could not be verified.":
    "HTTP {status}: la conexión se interrumpió al leer la respuesta. No se pudo verificar la validez del MCP.",
  "Connection diagnostics": "Diagnóstico de conexión",
  "No accessible HTTP response": "No se pudo obtener una respuesta HTTP",
  "HTTP response received": "Respuesta HTTP recibida",
  "Review browser access and CORS": "Revisar el acceso desde el navegador y CORS",
  "Expected preflight headers": "Cabeceras esperadas del preflight",
  "The browser did not expose an HTTP response. DNS, TLS certificates, firewall restrictions, CORS, mixed content or redirects may prevent access. This does not prove a CORS problem, a 404 or an invalid MCP server. Use the terminal check below to gather evidence.":
    "El navegador no expuso una respuesta HTTP. DNS, certificados TLS, restricciones del firewall, CORS, contenido mixto o redirecciones pueden impedir el acceso. Esto no demuestra un problema de CORS, un 404 ni un servidor MCP inválido. Usa la comprobación de terminal para obtener evidencia.",
  "Open the Inspector over HTTP or HTTPS to check browser access.":
    "Abre el Inspector mediante HTTP o HTTPS para comprobar el acceso desde el navegador.",
  "For a protected Orionis route, check the configured guard and the access token's validity. Use Authentication to supply a single Bearer token. The Inspector cannot refresh an expired JWT.":
    "Si la ruta de Orionis está protegida, comprueba el guard elegido y la validez del token de acceso. Envía un único token Bearer desde Autenticación. El Inspector no renueva los JWT expirados.",
  "Orionis returns this combination when an operation is denied. Check authorize(), the current user's permissions and the access token's abilities.":
    "Orionis devuelve esta combinación cuando se deniega una operación. Revisa authorize(), los permisos del usuario actual y los permisos del token de acceso.",
  "Check the exact Inspector origin, endpoint middleware and gateway policy. HTTP 403 alone does not identify which check denied access.":
    "Comprueba el origen exacto del Inspector, el middleware del endpoint y la política del gateway. El estado HTTP 403 por sí solo no identifica qué comprobación denegó el acceso.",
  "Orionis detected a missing or mismatched MCP header. Compare the request body with MCP-Protocol-Version, MCP-Method, MCP-Name and any MCP-Param-<alias> headers. Check whether a proxy changed them.":
    "Orionis detectó una cabecera MCP ausente o incoherente. Compara el cuerpo de la solicitud con MCP-Protocol-Version, MCP-Method, MCP-Name y las cabeceras MCP-Param-<alias> que correspondan. Comprueba si un proxy las modificó.",
  "The endpoint rejected MCP {version}. Check the supported versions in the JSON-RPC error and verify that this URL serves the expected Orionis application.":
    "El endpoint rechazó MCP {version}. Consulta las versiones compatibles en el error JSON-RPC y verifica que la URL corresponda a la aplicación Orionis esperada.",
  "The MCP server does not support {method}. Check the protocol revision and advertised capabilities.":
    "El servidor MCP no admite {method}. Revisa la versión del protocolo y las capacidades anunciadas.",
  "Orionis requires Accept to include both application/json and text/event-stream. Check the headers received by the server.":
    "Orionis exige que Accept incluya tanto application/json como text/event-stream. Comprueba las cabeceras recibidas por el servidor.",
  "Check the payload size against MCP_MAX_REQUEST_SIZE, HTTP_MAX_BODY_SIZE and any proxy limits.":
    "Compara el tamaño de la solicitud con MCP_MAX_REQUEST_SIZE, HTTP_MAX_BODY_SIZE y los límites del proxy.",
  "Orionis expects one Content-Type header with the media type application/json. Check for missing or duplicate headers.":
    "Orionis espera una sola cabecera Content-Type con el tipo de contenido application/json. Comprueba si hay cabeceras ausentes o duplicadas.",
  "Check the server logs for unavailable dependencies or exhausted request capacity. Active MCP streams occupy slots until closed.":
    "Consulta los registros del servidor para detectar dependencias no disponibles o límites de concurrencia alcanzados. Los flujos MCP activos ocupan capacidad hasta que se cierran.",
  "The server returned a JSON-RPC error for {method}. Review the method, parameters and response in the request inspector.":
    "El servidor devolvió un error JSON-RPC para {method}. Revisa el método, los parámetros y la respuesta en el inspector de solicitudes.",
  "A 404 means the requested route was not found on a responding server. A hostname that cannot be resolved is a DNS failure, not an HTTP 404.":
    "Un 404 significa que no se encontró la ruta solicitada en un servidor que respondió. Un nombre de host que no se puede resolver es un fallo de DNS, no un HTTP 404.",
  "Checking HTTP response and MCP discovery…": "Comprobando la respuesta HTTP y el descubrimiento MCP…",
  "Inspect the browser network panel and terminal diagnostics for DNS, TLS certificates, network restrictions and CORS. The failure alone does not establish the cause.":
    "Revisa el panel de red del navegador y el diagnóstico de terminal para comprobar DNS, certificados TLS, restricciones de red y CORS. El fallo por sí solo no establece la causa.",
  "Copy PowerShell command": "Copiar comando de PowerShell",
  "Command copied.": "Comando copiado.",
  "Copy failed. Select and copy the command manually.": "No se pudo copiar. Selecciona y copia el comando manualmente.",
  "Command for macOS / Linux": "Comando para macOS / Linux",
  "Invalid UTF-8 in MCP response": "La respuesta MCP contiene una secuencia UTF-8 inválida",
  "SSE stream exceeds the 500 event inspection limit":
    "El flujo SSE supera el límite de inspección de 500 eventos",
};
