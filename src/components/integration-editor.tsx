"use client";
import React, { useState } from "react";
export function IntegrationEditor({
  schema,
  onSave,
  disabled = false,
  canSubmit = true,
  submitHint,
}: {
  schema: {
    properties?: Record<
      string,
      { type?: string; enum?: unknown[]; "x-secret"?: boolean }
    >;
    required?: string[];
  };
  onSave: (value: Record<string, unknown>) => Promise<void>;
  disabled?: boolean;
  canSubmit?: boolean;
  submitHint?: string;
}) {
  const [values, setValues] = useState<Record<string, unknown>>({}),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <form
      className="integration-editor workspace-stack"
      onSubmit={async (event) => {
        event.preventDefault();
        if (disabled || !canSubmit || busy) return;
        setBusy(true);
        setError("");
        try {
          await onSave(values);
          setValues({});
        } catch {
          setError(
            "Could not save. Check the required fields and your tenant approval.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="integration-fields">
        {Object.entries(schema.properties ?? {}).map(([name, field]) => (
          <label key={name}>
            {name
              .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
              .replace(/\b(api|id|url|uri|tls|smtp|imap)\b/gi, (word) =>
                word.toUpperCase(),
              )
              .replace(/^./, (letter) => letter.toUpperCase())}
            {schema.required?.includes(name) ? " *" : ""}
            {field.enum || field.type === "boolean" ? (
              <select
                required={schema.required?.includes(name)}
                disabled={disabled || busy}
                value={String(values[name] ?? "")}
                onChange={(e) =>
                  setValues({
                    ...values,
                    [name]: (field.enum ?? [true, false]).find(
                      (value) => String(value) === e.target.value,
                    ),
                  })
                }
              >
                <option value="">Choose…</option>
                {(field.enum ?? [true, false]).map((v) => (
                  <option key={String(v)}>{String(v)}</option>
                ))}
              </select>
            ) : (
              <input
                autoComplete="off"
                required={schema.required?.includes(name)}
                disabled={disabled || busy}
                type={
                  field.type === "integer" || field.type === "number"
                    ? "number"
                    : field["x-secret"] || /secret|password|token/i.test(name)
                      ? "password"
                      : "text"
                }
                value={String(values[name] ?? "")}
                onChange={(e) =>
                  setValues({
                    ...values,
                    [name]:
                      field.type === "integer" || field.type === "number"
                        ? e.target.value === ""
                          ? undefined
                          : Number(e.target.value)
                        : e.target.value,
                  })
                }
              />
            )}
          </label>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      {submitHint && (
        <p className="muted" id="integration-submit-help">
          {submitHint}
        </p>
      )}
      <div className="workspace-actions">
        <button
          className="primary-button"
          disabled={disabled || busy || !canSubmit}
          aria-describedby={submitHint ? "integration-submit-help" : undefined}
          type="submit"
        >
          {busy ? "Saving…" : "Save integration"}
        </button>
      </div>
    </form>
  );
}
