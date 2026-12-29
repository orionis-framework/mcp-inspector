import {
  useForm,
  type UseFormRegister,
  type FieldValues,
} from "react-hook-form";
import type { JsonSchema } from "@/types/mcp";
import { fieldKind, invalidField, parseField } from "@/core/validation/form";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/react";
function Field({
  name,
  schema,
  required,
  register,
  sanitizeText,
  depth = 0,
}: {
  name: string;
  schema: JsonSchema;
  required: boolean;
  register: UseFormRegister<FieldValues>;
  sanitizeText?: (value: string) => string;
  depth?: number;
}) {
  const { t } = useI18n();
  const kind = fieldKind(schema, required);
  if (depth > 8) return <p>{t("Nested schema: use the JSON editor.")}</p>;
  if (!name || kind === "group")
    return (
      <fieldset className="schema-group">
        <legend>
          {name || t("Arguments")}
          {required ? " *" : ""}
        </legend>
        {Object.entries(schema.properties ?? {}).map(([key, s]) =>
          !key || /[.[\]]/.test(key) ||
          ["__proto__", "constructor", "prototype"].includes(key) ? (
            <p className="muted" key={key}>
              {t(
                'Edit property "{name}" in JSON to preserve its literal name.',
                { name: key },
              )}
            </p>
          ) : (
            <Field
              key={key}
              name={name ? name + "." + key : key}
              schema={s}
              required={schema.required?.includes(key) ?? false}
              register={register}
              sanitizeText={sanitizeText}
              depth={depth + 1}
            />
          ),
        )}
      </fieldset>
    );
  const opts = {
    setValueAs: (value: string) => parseField(kind, required, value),
    // A required enum may legitimately contain false, null or an empty string.
    validate: (value: unknown) => value !== invalidField && (!required || value !== undefined),
  };
  return (
    <label className="field">
      <span>
        {name.split(".").at(-1)}
        {required && <b className="accent"> *</b>}{" "}
        <small>{kind === "json" ? "JSON" : kind}</small>
      </span>
      {schema.enum || (kind === "boolean" && !required) ? (
        <select {...register(name, opts)}>
          <option value="">{t("Select…")}</option>
          {(schema.enum ?? [true, false]).map((v, i) => (
            <option key={i} value={JSON.stringify(v)}>
              {typeof v === "string" ? v : JSON.stringify(v)}
            </option>
          ))}
        </select>
      ) : kind === "boolean" ? (
        <input type="checkbox" {...register(name)} />
      ) : kind === "json" ? (
        <textarea
          rows={3}
          placeholder={schema.type === "array" ? "[]" : schema.type === "object" ? "{}" : t("Enter a JSON value")}
          {...register(name, opts)}
        />
      ) : (
        <input
          type={kind === "number" || kind === "integer" ? "number" : "text"}
          step={kind === "integer" ? 1 : "any"}
          {...register(name, opts)}
        />
      )}
      <small>{sanitizeText?.(schema.description ?? "") ?? schema.description}</small>
    </label>
  );
}
export function SchemaForm({
  schema,
  onApply,
  sanitizeText,
}: {
  schema: JsonSchema;
  onApply: (value: unknown) => void;
  sanitizeText?: (value: string) => string;
}) {
  const { t } = useI18n();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();
  return (
    <form onSubmit={handleSubmit(onApply)}>
      <Field name="" schema={schema} required={false} register={register} sanitizeText={sanitizeText} />
      {Object.keys(errors).length > 0 && (
        <p className="error">{t("Complete required fields and check JSON values.")}</p>
      )}
      <Button type="submit" variant="secondary" size="sm">
        {t("Apply to JSON editor")}
      </Button>
      <p className="muted tiny">
        {t(
          "JSON Schema remains authoritative. Use JSON for unions, references and complex array items.",
        )}
      </p>
    </form>
  );
}
