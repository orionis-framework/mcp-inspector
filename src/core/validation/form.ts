import type { JsonSchema } from "../../types/mcp";

/** Leave optional nested objects absent until explicitly supplied as JSON. */
export function fieldKind(schema: JsonSchema, required: boolean) {
  if (schema.enum) return "enum";
  if (schema.type === "object" && required && Object.keys(schema.properties ?? {}).length)
    return "group";
  switch (schema.type) {
    case "boolean":
    case "integer":
    case "number":
    case "string":
      return schema.type;
    default:
      // msgspec emits anyOf for nullable fields and local $ref for recursive inputs.
      return "json";
  }
}

export const invalidField = Symbol("Invalid JSON field");

export function parseField(kind: ReturnType<typeof fieldKind>, required: boolean, raw: string): unknown {
  if (raw === "") return required && kind === "string" ? "" : undefined;
  if (kind === "string") return raw;
  try {
    if (kind === "integer" || kind === "number") {
      const value = Number(raw);
      return Number.isFinite(value) ? value : invalidField;
    }
    return JSON.parse(raw, (_, value: unknown) => {
      if (typeof value === "number" && !Number.isFinite(value)) throw new RangeError();
      return value;
    });
  } catch {
    return invalidField;
  }
}
