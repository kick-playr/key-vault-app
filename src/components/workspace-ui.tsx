"use client";
import React, { useEffect, useId, useState } from "react";

export type WorkspaceTab = {
  id: string;
  label: string;
  content: React.ReactNode;
  dirty?: boolean;
};
export function WorkspaceTabs({
  label,
  tabs,
  defaultTab,
  pageTitle,
}: {
  label: string;
  tabs: WorkspaceTab[];
  defaultTab?: string;
  pageTitle?: string;
}) {
  const uid = useId();
  const fallback = defaultTab ?? tabs[0]?.id ?? "";
  const [active, setActive] = useState(fallback);
  useEffect(() => {
    const sync = () => {
      const candidate = window.location.hash.slice(1);
      setActive(
        tabs.some((tab) => tab.id === candidate) ? candidate : fallback,
      );
    };
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, [fallback, tabs.map((tab) => tab.id).join("|")]);
  function choose(id: string) {
    setActive(id);
    window.history.pushState(
      {
        ...window.history.state,
        vaultIndex: (window.history.state?.vaultIndex ?? 0) + 1,
      },
      "",
      "#" + id,
    );
    window.dispatchEvent(new window.Event("hashchange"));
  }
  useEffect(() => {
    const base = document.title
      .split(" · ")
      .filter((part) => !tabs.some((tab) => tab.label === part))
      .join(" · ");
    document.title = `${tabs.find((tab) => tab.id === active)?.label ?? ""} · ${pageTitle ?? base}`;
  }, [active, pageTitle]);
  return (
    <div className="workspace-tabs">
      <div role="tablist" aria-label={label} className="workspace-tab-rail">
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`${uid}-${tab.id}-tab`}
            aria-controls={`${uid}-${tab.id}-panel`}
            aria-selected={active === tab.id}
            tabIndex={active === tab.id ? 0 : -1}
            onClick={() => choose(tab.id)}
            onKeyDown={(event) => {
              const next =
                event.key === "Home"
                  ? 0
                  : event.key === "End"
                    ? tabs.length - 1
                    : event.key === "ArrowRight"
                      ? (index + 1) % tabs.length
                      : event.key === "ArrowLeft"
                        ? (index + tabs.length - 1) % tabs.length
                        : -1;
              if (next < 0) return;
              event.preventDefault();
              choose(tabs[next]!.id);
              document.getElementById(`${uid}-${tabs[next]!.id}-tab`)?.focus();
            }}
          >
            {tab.label}
            {tab.dirty && (
              <span className="unsaved-indicator">
                <span aria-hidden="true"> •</span>
                <span className="sr-only"> Unsaved changes</span>
              </span>
            )}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <section
          key={tab.id}
          role="tabpanel"
          id={`${uid}-${tab.id}-panel`}
          aria-labelledby={`${uid}-${tab.id}-tab`}
          hidden={active !== tab.id}
          tabIndex={0}
        >
          {tab.content}
        </section>
      ))}
    </div>
  );
}
export function EmptyState({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="workspace-empty" role="status">
      <strong>{title}</strong>
      {children && <p>{children}</p>}
    </div>
  );
}
