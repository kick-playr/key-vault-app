"use client";
import React, { useState } from "react";
import { ArchiveBoxXMarkIcon } from "@heroicons/react/24/outline";
export function KeyRotationPanel({
  instances,
  onRetire,
  onDirty,
}: {
  instances: { _id: string; applicationId: string; retired: boolean }[];
  onRetire: (id: string, confirmation: string, reason: string) => Promise<void>;
  onDirty?: (dirty: boolean) => void;
}) {
  const [selected, setSelected] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <section className="workspace-stack">
      <h2>Application instances</h2>
      <p>
        Disconnected instances continue to block key activation. Retire one only
        after verifying that the process is permanently stopped.
      </p>
      {!instances.some((instance) => !instance.retired) && (
        <p className="muted">No active instances reported.</p>
      )}
      {instances
        .filter((instance) => !instance.retired)
        .map((instance) => (
          <div className="workspace-resource-row" key={instance._id}>
            <div>
              <code>{instance._id}</code>
              <p className="muted">{instance.applicationId}</p>
            </div>
            <button
              type="button"
              className="danger-button"
              disabled={busy}
              onClick={() => {
                setSelected(instance._id);
                setConfirmation("");
                setReason("");
                setError("");
                onDirty?.(false);
              }}
            >
              <ArchiveBoxXMarkIcon aria-hidden="true" />
              Retire stopped instance
            </button>
          </div>
        ))}
      {selected && (
        <form
          className="workspace-stack"
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            setError("");
            try {
              await onRetire(selected, confirmation, reason);
              setSelected("");
              onDirty?.(false);
            } catch {
              setError(
                "Could not retire this instance. Your confirmation is retained; check its state before retrying.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <p>
            Type <code>PERMANENTLY STOPPED {selected}</code> to confirm that
            this process will not return.
          </p>
          <div className="workspace-form-grid">
            <label>
              Permanent stop confirmation
              <input
                disabled={busy}
                value={confirmation}
                onChange={(event) => {
                  setConfirmation(event.target.value);
                  onDirty?.(true);
                }}
              />
            </label>
            <label>
              Retirement reason
              <input
                disabled={busy}
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value);
                  onDirty?.(true);
                }}
              />
            </label>
          </div>
          {error && (
            <p role="alert" className="error-banner">
              {error}
            </p>
          )}
          <div className="workspace-actions">
            <button
              type="submit"
              className="danger-button"
              disabled={
                busy ||
                confirmation !== `PERMANENTLY STOPPED ${selected}` ||
                !reason.trim()
              }
            >
              <ArchiveBoxXMarkIcon aria-hidden="true" />
              {busy ? "Retiring…" : "Confirm permanent stop"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setSelected("");
                onDirty?.(false);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
