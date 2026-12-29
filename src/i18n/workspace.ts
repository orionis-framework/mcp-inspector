export const workspaceEs: Record<string, string> = {
  "MCP Explorer": "Explorador MCP",
  EXPLORER: "EXPLORADOR",
  "Filter explorer": "Filtrar explorador",
  "Find a capability…": "Buscar una capacidad…",
  Server: "Servidor",
  Overview: "Resumen",
  Capabilities: "Capacidades",
  Tools: "Herramientas",
  "No tools discovered": "No se han descubierto herramientas",
  Resources: "Recursos",
  "Resource Templates": "Plantillas de recursos",
  Prompts: "Prompts",
  Completions: "Autocompletado",
  Subscriptions: "Suscripciones",
  Diagnostics: "Diagnósticos",
  Protocol: "Protocolo",
  Schemas: "Esquemas",
  Security: "Seguridad",
  Performance: "Rendimiento",
  "AI Readiness": "Preparación para IA",
  History: "Historial",
  "Browser-only workspace": "Espacio de trabajo en el navegador",
  "Requests go directly to your endpoint.":
    "Las solicitudes van directamente a tu endpoint.",
  "Request Inspector": "Inspector de solicitudes",
  "Select request": "Seleccionar solicitud",
  "Choose a request": "Elige una solicitud",
  "Collapse console": "Contraer consola",
  Request: "Solicitud",
  Response: "Respuesta",
  Headers: "Encabezados",
  Timeline: "Cronología",
  Logs: "Registros",
  "Download request": "Descargar solicitud",
  "{type} copied (redacted)": "{type} copiado (datos sensibles ocultos)",
  "Clipboard unavailable. Download the request instead.":
    "El portapapeles no está disponible. Descarga la solicitud.",
  "The browser controls preflight, Origin and transport headers. Unexposed response headers are unavailable.":
    "El navegador controla el preflight, Origin y los headers de transporte. Los headers de respuesta no expuestos no están disponibles.",
  "Cache hit": "Respuesta de caché",
  "Response recorded": "Respuesta registrada",
  "// Your requests, responses and events will appear here.\n// Connect an MCP endpoint to begin.":
    "// Tus solicitudes, respuestas y eventos aparecerán aquí.\n// Conecta un endpoint MCP para comenzar.",
  network: "red",
  authentication: "autenticación",
  timeout: "tiempo agotado",
  cancelled: "cancelada",
  protocol: "protocolo",
  validation: "validación",
  "YOUR MCP WORKSPACE": "TU ESPACIO DE TRABAJO MCP",
  "Server overview": "Resumen del servidor",
  "Clarity for every connection.": "Claridad en cada conexión.",
  "Inspect capabilities. Verify contracts. Understand every response.":
    "Inspecciona capacidades. Verifica contratos. Comprende cada respuesta.",
  "Connect your MCP server and turn protocol traffic into actionable insight.":
    "Conecta tu servidor MCP y convierte el tráfico del protocolo en información útil.",
  Connected: "Conectado",
  "Awaiting connection": "Esperando conexión",
  "MCP 2026-07-28 · STATELESS": "MCP 2026-07-28 · SIN ESTADO",
  "Your server.": "Tu servidor.",
  "Understood.": "Sin dudas.",
  "Explore tools, validate schemas and inspect requests in one focused workspace. Everything runs in your browser.":
    "Explora herramientas, valida esquemas e inspecciona solicitudes en un solo lugar. Todo funciona en tu navegador.",
  "No backend": "Sin backend",
  "No proxy": "Sin proxy",
  "Local reports": "Reportes locales",
  "Enter your endpoint above to get started":
    "Introduce tu endpoint arriba para comenzar",
  PROTOCOL: "PROTOCOLO",
  "Stateless by design": "Sin estado por diseño",
  "Self-contained requests with per-request version and capability metadata.":
    "Solicitudes independientes con metadata de versión y capacidades en cada petición.",
  "Inspect capabilities": "Inspeccionar capacidades",
  "PRODUCTION READINESS": "PREPARACIÓN PARA PRODUCCIÓN",
  "{evaluated} of {applicable} applicable checks evaluated.":
    "{evaluated} de {applicable} comprobaciones aplicables evaluadas.",
  "Readiness is based on collected evidence. Untested checks never count as passed.":
    "La preparación se basa en evidencia recopilada. Las comprobaciones no ejecutadas nunca cuentan como aprobadas.",
  "Review evidence": "Revisar evidencia",
  "OBSERVED PERFORMANCE": "RENDIMIENTO OBSERVADO",
  "Request latency": "Latencia de solicitudes",
  "Round trip": "Ida y vuelta",
  "Latency data appears after your first request.":
    "Los datos de latencia aparecerán después de tu primera solicitud.",
  "Browser round trip includes network, preflight and server work.":
    "El tiempo de ida y vuelta incluye red, preflight y trabajo del servidor.",
  "{errors} errors · {timeouts} timeouts · {cancelled} cancellations.":
    "{errors} errores · {timeouts} tiempos agotados · {cancelled} cancelaciones.",
  "Server connection requirements": "Requisitos de conexión del servidor",
  "Use an HTTP(S) endpoint that supports MCP 2026-07-28 and permits this origin through CORS.":
    "Usa un endpoint HTTP(S) compatible con MCP 2026-07-28 que permita este origen mediante CORS.",
  "Read guide": "Leer guía",
  "Close dialog": "Cerrar diálogo",
  "Possible CORS block or connectivity problem":
    "Posible bloqueo CORS o problema de conectividad",
  "Fetch cannot confirm the cause. Check DNS, TLS, connectivity, mixed content, redirects and the browser network console. The inspector rejects redirects to avoid forwarding credentials. A network error does not establish an MCP server defect.":
    "Fetch no permite confirmar la causa. Revisa DNS, TLS, conectividad, contenido mixto, redirecciones y la consola de red del navegador. El inspector rechaza redirecciones para no reenviar credenciales. Un error de red no demuestra un fallo del servidor MCP.",
  "Current inspector origin:": "Origen actual del inspector:",
  "The server policy must allow this exact origin.":
    "La política del servidor debe permitir este origen exacto.",
  "For cross-origin POST requests with JSON and MCP headers, the browser checks access with OPTIONS unless it has a cached preflight. Orionis normally returns 204 with the allowed origin and headers. The POST response must also allow this origin.":
    "Para solicitudes POST entre orígenes con JSON y cabeceras MCP, el navegador comprueba el acceso con OPTIONS salvo que tenga un preflight en caché. Orionis suele devolver 204 con el origen y las cabeceras permitidas. La respuesta a POST también debe permitir este origen.",
  "These sample response headers use the names from this request. Let OPTIONS succeed without credentials. For tools with x-mcp-header mappings, also allow the corresponding MCP-Param-<alias> headers.":
    "Estas cabeceras de respuesta de ejemplo usan los nombres de esta solicitud. Permite que OPTIONS responda sin credenciales. Si tus herramientas usan x-mcp-header, autoriza también las cabeceras MCP-Param-<alias> correspondientes.",
  "Check the preflight from a terminal":
    "Comprobar el preflight desde una terminal",
  "Inspect the status and Access-Control-Allow-* headers. This command sends only header names for authorization and executes no MCP operation. cURL does not enforce browser CORS.":
    "Revisa el estado y las cabeceras Access-Control-Allow-*. Este comando solo envía los nombres de las cabeceras de autorización y no ejecuta ninguna operación MCP. cURL no aplica las restricciones CORS del navegador.",
  "Equivalent POST request": "Solicitud POST equivalente",
  "Export request": "Exportar solicitud",
};
