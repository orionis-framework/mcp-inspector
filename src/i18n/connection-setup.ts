export const connectionSetupEs: Record<string, string> = {
  "Orionis server setup": "Configurar el servidor Orionis",
  "In Orionis {version}, run {list} in your application and use the HTTP endpoint registered with Mcp.web(). The browser cannot connect to a local STDIO handle.":
    "En Orionis {version}, ejecuta {list} en tu aplicación y usa la ruta HTTP registrada con Mcp.web(). El navegador no puede conectarse a un servidor local por STDIO.",
  "With the Slim MCP skeleton, run {command} and connect to {endpoint} at the default development address. Select echo and send a message to verify that the tool returns it unchanged.":
    "Con la plantilla Slim MCP, ejecuta {command} y conéctate a la dirección de desarrollo predeterminada {endpoint}. Selecciona echo y envía un mensaje para comprobar que la herramienta lo devuelve sin cambios.",
  "Protected HTTP endpoints": "Endpoints HTTP protegidos",
  "Check the destination before entering credentials. For a protected Orionis route, select Authentication → Bearer token and paste only the personal access token (token guard) or JWT access token (jwt guard) in Credential. The Inspector adds the Bearer prefix. Never enter a refresh token or put credentials in a URL.":
    "Verifica el destino antes de introducir credenciales. Para una ruta protegida de Orionis, elige Autenticación → Token Bearer y pega solo el token de acceso personal (guard token) o el token de acceso JWT (guard jwt) en Credencial. El Inspector añade el prefijo Bearer. Nunca introduzcas un token de renovación ni incluyas credenciales en la URL.",
  "Orionis authenticates each POST independently. Disconnect before changing credentials and reconnect to refresh the catalog. Operations can be hidden or denied by server policies even after discovery succeeds.":
    "Orionis autentica cada POST de forma independiente. Desconecta antes de cambiar las credenciales y vuelve a conectar para actualizar el catálogo. Las políticas del servidor pueden ocultar o denegar operaciones aunque el descubrimiento tenga éxito.",
  "Orionis MCP authentication and authorization": "Autenticación y autorización MCP en Orionis",
  "Browser access and CORS": "Acceso desde el navegador y CORS",
  "The Orionis installer sets CORS_ALLOW_ORIGINS to list:[] for apps with config/mcp.py. Replace that empty list in .env to allow the Inspector. A standalone Slim MCP checkout trusts the hosted Inspector when the setting is absent. The core McpConfig defaults to an empty list.":
    "El instalador de Orionis establece CORS_ALLOW_ORIGINS en list:[] cuando existe config/mcp.py. Sustituye esa lista vacía en .env para permitir el Inspector. Si clonas Slim MCP directamente y omites la variable, la plantilla permite el Inspector público. La clase McpConfig del núcleo usa una lista vacía por defecto.",
  "If needed, merge these settings into the application's .env and restart Orionis. Preserve existing clients and allow only trusted origins.":
    "Si es necesario, integra estos ajustes en el .env de tu aplicación y reinicia Orionis. Conserva la configuración de los clientes existentes y permite solo orígenes de confianza.",
  "Copy .env example": "Copiar ejemplo .env",
  "Environment example copied.": "Ejemplo de entorno copiado.",
  "Copy unavailable. Select and copy the example manually.":
    "No se pudo copiar. Selecciona y copia el ejemplo manualmente.",
  "This example includes the public inspector and this preview's origin. Retain only the origins you use.":
    "Este ejemplo incluye el inspector público y el origen de esta vista previa. Conserva únicamente los orígenes que utilices.",
  "Orionis reflects the requested headers when CORS_ALLOW_HEADERS uses a wildcard. For a restricted list, permit Content-Type, MCP-Method, MCP-Protocol-Version, MCP-Name and any required Authorization, custom or Mcp-Param-* headers by their exact names.":
    "Orionis devuelve los nombres de las cabeceras solicitadas cuando CORS_ALLOW_HEADERS usa un comodín. Si restringes la lista, permite Content-Type, MCP-Method, MCP-Protocol-Version, MCP-Name y, cuando corresponda, Authorization y los nombres exactos de las cabeceras personalizadas y Mcp-Param-*.",
  "In a standard application, config/mcp.py and config/http.py both read CORS_ALLOW_ORIGINS. MCP checks the exact origin before CORS handles OPTIONS. Include the scheme, host and any nondefault port, without a path, trailing slash or wildcard. Setting list:[] rejects every request with an Origin header at the MCP layer.":
    "En una aplicación estándar, config/mcp.py y config/http.py leen CORS_ALLOW_ORIGINS. MCP comprueba el origen exacto antes de que CORS atienda OPTIONS. Incluye esquema, host y puerto si difiere del predeterminado, sin ruta, barra final ni comodín. Con list:[], MCP rechaza toda solicitud que incluya la cabecera Origin.",
  "Orionis handles OPTIONS automatically. Allow POST. The Inspector sends no cookies and does not require CORS_ALLOW_CREDENTIALS. Exposing WWW-Authenticate lets it read Bearer challenges.":
    "Orionis atiende OPTIONS automáticamente. Permite POST. El Inspector no envía cookies ni requiere CORS_ALLOW_CREDENTIALS. Exponer WWW-Authenticate le permite leer los desafíos de autenticación Bearer.",
  "What a successful preflight must include": "Qué debe incluir un preflight correcto",
  "Check that OPTIONS returns 2xx and permits this origin and the requested headers. POST is a CORS-safelisted method. The POST response must also allow this origin.":
    "Comprueba que OPTIONS devuelva 2xx y permita este origen y las cabeceras solicitadas. POST figura entre los métodos permitidos por defecto en CORS. La respuesta a POST también debe permitir este origen.",
  "CORS settings cannot fix an untrusted TLS certificate, an unresolved hostname or a firewall restriction. Compare the browser's network details with the credential-free terminal preflight and analyze its output in the connection diagnostics.":
    "Configurar CORS no corrige un certificado TLS no confiable, un dominio que no resuelve o una restricción del firewall. Compara los detalles de red del navegador con el preflight de terminal sin credenciales y analiza su salida en los diagnósticos de conexión.",
  "Orionis MCP configuration reference": "Referencia de configuración MCP de Orionis",
};
