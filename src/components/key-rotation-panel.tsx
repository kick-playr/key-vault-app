"use client";
import React, { useState } from "react";
import { ArchiveBoxXMarkIcon } from "@heroicons/react/24/outline";
export function KeyRotationPanel({
  instances,
  onRetire,
  onDirty,
  disabled = false,
  disabledReason,
}: {
  instances: { _id: string; applicationId: string; retired: boolean }[];
  onRetire: (id: string, confirmation: string, reason: string) => Promise<void>;
  onDirty?: (dirty: boolean) => void;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const [selected, setSelected] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const active = instances.filter((instance) => !instance.retired);
  const matching = active.filter((instance) =>
    `${instance._id} ${instance.applicationId}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const pages = Math.max(1, Math.ceil(matching.length / 10));
  const current = Math.min(page, pages - 1);
  return (
    <section className="workspace-stack">
      <h2>Application instances</h2>
      <p>
        Disconnected instances continue to block key activation. Retire one only
        after verifying that the process is permanently stopped.
      </p>
      {disabledReason && <p className="permission-note">{disabledReason}</p>}
      {active.length > 10 && (
        <label className="field workspace-search">
          Search instances
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
          />
        </label>
      )}
      {!active.length && <p className="muted">No active instances reported.</p>}
      {!!active.length && !matching.length && (
        <p role="status">No matching instances.</p>
      )}
      {matching.slice(current * 10, current * 10 + 10).map((instance) => (
        <div className="workspace-resource-row" key={instance._id}>
          <div>
            <code>{instance._id}</code>
            <p className="muted">{instance.applicationId}</p>
          </div>
          <button
            type="button"
            className="danger-button"
            disabled={busy || disabled}
            onClick={() => {
              if (
                selected &&
                (confirmation || reason) &&
                !window.confirm(
                  "Discard the pending instance retirement confirmation?",
                )
              )
                return;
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
      {matching.length > 10 && (
        <div className="application-links-pagination">
          <span>
            {matching.length} active instances · Page {current + 1} of {pages}
          </span>
          <div className="workspace-actions">
            <button
              type="button"
              disabled={current === 0}
              onClick={() => setPage(current - 1)}
            >
              Previous instances
            </button>
            <button
              type="button"
              disabled={current + 1 >= pages}
              onClick={() => setPage(current + 1)}
            >
              Next instances
            </button>
          </div>
        </div>
      )}
      {selected && (
        <form
          className="workspace-stack"
          onSubmit={async (event) => {
            event.preventDefault();
            if (disabled) return;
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
                disabled={busy || disabled}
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
                disabled={busy || disabled}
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
                disabled ||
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
