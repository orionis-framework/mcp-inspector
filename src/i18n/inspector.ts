export const inspectorEs: Record<string, string> = {
  "Completion context must be an object of string values.":
    "El contexto de autocompletado debe ser un objeto con valores de texto.",
  "Other arguments for completion (optional JSON object)":
    "Otros argumentos para el autocompletado (objeto JSON opcional)",
  "The local JSON editor could not load. Reload this panel to try again.":
    "No se pudo cargar el editor JSON local. Vuelve a abrir este panel para intentarlo de nuevo.",
  "The JSON editor accepts up to {limit} characters. Larger edits are rejected.":
    "El editor JSON admite hasta {limit} caracteres. Los cambios que superen el límite se rechazan.",
  Diagnostics: "Diagnósticos",
  "Every status carries evidence. “Not Tested” and “Blocked” are never counted as successful.":
    "Cada estado incluye evidencia. «No probado» y «Bloqueado» nunca se consideran éxitos.",
  "Connect a server, then run safe tests to gather evidence.":
    "Conecta un servidor y ejecuta las pruebas seguras para recopilar evidencia.",
  "Workspace / History": "Espacio de trabajo / Historial",
  "Execution history": "Historial de ejecución",
  "Last 250 requests, held in memory for this tab.":
    "Últimas 250 solicitudes, almacenadas en memoria para esta pestaña.",
  "No requests yet.": "Aún no hay solicitudes.",
  pending: "pendiente",
  "Server / Capabilities": "Servidor / Capacidades",
  "Declared capabilities": "Capacidades declaradas",
  "Optional capabilities are available only when advertised. Extensions are displayed without implicitly enabling them.":
    "Las capacidades opcionales solo están disponibles cuando el servidor las declara. Las extensiones se muestran sin habilitarlas automáticamente.",
  "Not discovered": "Sin descubrimiento",
  "Argument completions": "Autocompletado de argumentos",
  Subscriptions: "Suscripciones",
  tool: "herramienta",
  resource: "recurso",
  template: "plantilla",
  prompt: "prompt",
  completions: "autocompletado",
  subscriptions: "suscripciones",
  Inspector: "Inspector",
  "Explore this optional server capability.":
    "Explora esta capacidad opcional del servidor.",
  "Read-only hint": "Indicación de solo lectura",
  "May change data": "Puede modificar datos",
  "Destructive hint": "Indicación de operación destructiva",
  "Annotations are untrusted server hints.":
    "Las anotaciones son indicaciones no verificadas del servidor.",
  "Arguments · JSON": "Argumentos · JSON",
  Form: "Formulario",
  "Schemas & annotations": "Esquemas y anotaciones",
  "Loading local editor…": "Cargando el editor local…",
  "Arguments (JSON object of string values)":
    "Argumentos (objeto JSON con valores de texto)",
  "Prompt arguments": "Argumentos del prompt",
  "Resource URI": "URI del recurso",
  "Enter an absolute URI and replace all template variables before reading.":
    "Escribe una URI absoluta y sustituye todas las variables de la plantilla antes de leer el recurso.",
  "(expand the template before reading)":
    "(expande la plantilla antes de leer)",
  "MIME type:": "Tipo MIME:",
  "Not declared": "No declarado",
  "Requires the declared completions capability. References identify an advertised prompt or resource template.":
    "Requiere que el servidor declare la capacidad de autocompletado. Las referencias identifican un prompt o una plantilla de recurso declarados.",
  "Reference type": "Tipo de referencia",
  Reference: "Referencia",
  "Argument name": "Nombre del argumento",
  "Value to complete": "Valor a completar",
  "Subscription filters JSON": "Filtros de suscripción en JSON",
  "Prompt name": "Nombre del prompt",
  "Resource template URI": "URI de la plantilla del recurso",
  "Request-scoped SSE notifications. Select only declared filters. This manual listener closes after 60 seconds or on cancellation.":
    "Notificaciones SSE limitadas a esta solicitud. Selecciona solo filtros declarados. La escucha manual se cierra después de 60 segundos o al cancelar.",
  DESTINATION: "DESTINO",
  "No endpoint connected": "No hay un endpoint conectado",
  Cancel: "Cancelar",
  "Execute tool": "Ejecutar herramienta",
  Listen: "Escuchar",
  "Execute request": "Ejecutar solicitud",
  Result: "Resultado",
  "This operation is incomplete. The server requested a continuation; this Inspector displays the response but does not continue MRTR requests. Use a client supporting the required input capability or requestState continuation.":
    "Esta operación está incompleta. El servidor solicitó una continuación; este Inspector muestra la respuesta, pero no continúa solicitudes MRTR. Utiliza un cliente que admita la capacidad de entrada requerida o la continuación con requestState.",
  "Export result": "Exportar resultado",
  "Execute this tool?": "¿Ejecutar esta herramienta?",
  "Tool calls may read or modify real data. Review the endpoint and arguments before sending.":
    "Las herramientas pueden leer o modificar datos reales. Revisa el endpoint y los argumentos antes de enviar la solicitud.",
  "The server declares a read-only hint. This hint is not a security guarantee.":
    "El servidor declara una indicación de solo lectura. Esta indicación no es una garantía de seguridad.",
  "This tool may have side effects, including creating, changing or deleting data.":
    "Esta herramienta puede tener efectos secundarios, como crear, modificar o eliminar datos.",
  "Invalid JSON": "JSON no válido",
  "Confirm execution": "Confirmar ejecución",
  "Prompt arguments must be an object of string values.":
    "Los argumentos del prompt deben ser un objeto con valores de texto.",
  "Required argument: {name}": "Argumento obligatorio: {name}",
  "Unknown prompt argument: {name}": "Argumento de prompt desconocido: {name}",
  "Invalid JSON: {details}": "JSON no válido: {details}",
  "Nested schema: use the JSON editor.":
    "Esquema anidado: utiliza el editor JSON.",
  Arguments: "Argumentos",
  'Edit property "{name}" in JSON to preserve its literal name.':
    'Edita la propiedad "{name}" en JSON para conservar su nombre literal.',
  "Select…": "Selecciona…",
  "Complete required fields.": "Completa los campos obligatorios.",
  "Apply to JSON editor": "Aplicar al editor JSON",
  "JSON Schema remains authoritative. Use JSON for unions, references and complex array items.":
    "JSON Schema es la referencia para validar los datos. Utiliza JSON para uniones, referencias y elementos complejos de arreglos.",
  "JSON arguments editor": "Editor de argumentos JSON",
  "Loading local JSON editor…": "Cargando el editor JSON local…",
};
