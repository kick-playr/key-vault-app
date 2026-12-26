"use client";
import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  CheckIcon,
  ShareIcon,
  EyeIcon,
  EyeSlashIcon,
  ArrowPathIcon,
  LinkIcon,
  TrashIcon,
  PencilSquareIcon,
  PlusIcon,
  KeyIcon,
  LockClosedIcon,
  ShieldCheckIcon,
  Square2StackIcon,
} from "@heroicons/react/24/outline";
import { ArchitectureOverview } from "./architecture-overview";
import { DiscardDialog } from "./discard-dialog";
import { WorkspaceTabs, EmptyState } from "./workspace-ui";
import { ThemeSwitcher } from "./theme-switcher";
import { useConsoleNavigation } from "./use-console-navigation";
import { consoleHref, type ConsoleRoute } from "../lib/console-route";
import { loadResourceCatalogue } from "../lib/static-resource-catalogue";
import { IntegrationEditor } from "./integration-editor";
import { TenantConsentPanel } from "./tenant-consent-panel";
import { useDocumentTitle } from "./use-document-title";
import { KeyRotationPanel } from "./key-rotation-panel";
type Resource = {
  _id: string;
  name: string;
  kind: string;
  currentVersionId: string;
  currentVersionNumber: number;
  revision: number;
  enabled?: boolean;
  custody?: "admin-managed" | "workload-only";
  ownerType?: "application" | "tenant";
  ownerId?: string;
};
const applicationName = (app: {
  name?: string;
  displayName?: string;
  _id: string;
}) => app.name || app.displayName || app._id;

type Link = { resourceId: string; accessName: string; versionPolicy: string };
export function StaticResourceTable({
  resources,
  links,
  onSave,
  disabled = false,
  onDirty,
}: {
  resources: Resource[];
  links: Link[];
  onSave: (rows: Link[]) => Promise<void>;
  disabled?: boolean;
  onDirty?: (dirty: boolean) => void;
}) {
  const [selected, setSelected] = useState<Record<string, Link>>(() =>
      Object.fromEntries(links.map((l) => [l.resourceId, l])),
    ),
    [search, setSearch] = useState(""),
    [env, setEnv] = useState(""),
    [filter, setFilter] = useState<"all" | "linked" | "unlinked">("all"),
    [page, setPage] = useState(0),
    [busy, setBusy] = useState(false),
    [saveError, setSaveError] = useState("");
  const serialize = (rows: Link[]) =>
    JSON.stringify(
      [...rows].sort((a, b) => a.resourceId.localeCompare(b.resourceId)),
    );
  const pending = serialize(Object.values(selected)) !== serialize(links);
  useEffect(() => {
    onDirty?.(pending);
  }, [pending, onDirty]);
  const filtered = resources.filter(
      (r) =>
        r.name.toLowerCase().includes(search.toLowerCase()) &&
        (selected[r._id]?.accessName ?? "")
          .toLowerCase()
          .includes(env.toLowerCase()) &&
        (filter === "all" || (filter === "linked") === !!selected[r._id]),
    ),
    pages = Math.max(1, Math.ceil(filtered.length / 20)),
    current = Math.min(page, pages - 1);
  const update = (id: string, patch: Partial<Link>) =>
    setSelected({ ...selected, [id]: { ...selected[id]!, ...patch } });
  return (
    <>
      <div
        className="application-links-scroll"
        role="region"
        aria-label="Resource mappings"
        tabIndex={0}
      >
        <table className="application-links-table">
          <thead>
            <tr>
              <th>
                Link{" "}
                <button
                  aria-label="Linked"
                  aria-pressed={filter === "linked"}
                  onClick={() => {
                    setFilter(filter === "linked" ? "all" : "linked");
                    setPage(0);
                  }}
                >
                  Linked
                </button>
                <button
                  aria-label="Unlinked"
                  aria-pressed={filter === "unlinked"}
                  onClick={() => {
                    setFilter(filter === "unlinked" ? "all" : "unlinked");
                    setPage(0);
                  }}
                >
                  Unlinked
                </button>
              </th>
              <th>
                Secret / key purpose
                <input
                  type="search"
                  aria-label="Search key"
                  placeholder="Search key"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(0);
                  }}
                />
              </th>
              <th>ID</th>
              <th>Version</th>
              <th>
                ENV / access name
                <input
                  type="search"
                  aria-label="Filter by ENV"
                  placeholder="ENV"
                  value={env}
                  onChange={(e) => {
                    setEnv(e.target.value);
                    setPage(0);
                  }}
                />
              </th>
            </tr>
          </thead>
          <tbody>
            {!filtered.length && (
              <tr>
                <td colSpan={5}>
                  No matching resources. Adjust the filters or create a
                  resource.
                </td>
              </tr>
            )}
            {filtered.slice(current * 20, current * 20 + 20).map((resource) => (
              <tr
                key={resource._id}
                className={selected[resource._id] ? "is-linked" : undefined}
              >
                <td>
                  <input
                    aria-label={`Link ${resource.name}`}
                    type="checkbox"
                    disabled={disabled || busy}
                    checked={!!selected[resource._id]}
                    onChange={(e) => {
                      if (e.target.checked)
                        setSelected({
                          ...selected,
                          [resource._id]: {
                            resourceId: resource._id,
                            accessName: "",
                            versionPolicy: "latest",
                          },
                        });
                      else {
                        const next = { ...selected };
                        delete next[resource._id];
                        setSelected(next);
                      }
                    }}
                  />
                </td>
                <td>
                  <strong>{resource.name}</strong>
                  <small style={{ display: "block" }}>{resource.kind}</small>
                </td>
                <td>
                  <code title={resource._id}>
                    {resource._id.length > 20
                      ? resource._id.slice(0, 18) + "…"
                      : resource._id}
                  </code>
                </td>
                <td>
                  {selected[resource._id] ? (
                    <>
                      <select
                        aria-label={`Version ${resource.name}`}
                        disabled={disabled || busy}
                        value={
                          selected[resource._id]!.versionPolicy === "latest"
                            ? "latest"
                            : "pinned"
                        }
                        onChange={(e) =>
                          update(resource._id, {
                            versionPolicy:
                              e.target.value === "latest"
                                ? "latest"
                                : resource.currentVersionId,
                          })
                        }
                      >
                        <option value="latest">Latest</option>
                        <option value="pinned">Specific version</option>
                      </select>
                      {selected[resource._id]!.versionPolicy !== "latest" && (
                        <input
                          aria-label={`Version ID ${resource.name}`}
                          value={selected[resource._id]!.versionPolicy}
                          disabled={disabled || busy}
                          onChange={(e) =>
                            update(resource._id, {
                              versionPolicy: e.target.value,
                            })
                          }
                        />
                      )}
                    </>
                  ) : (
                    <span>—</span>
                  )}
                </td>
                <td>
                  {selected[resource._id] && (
                    <input
                      aria-label={`ENV ${resource.name}`}
                      disabled={disabled || busy}
                      value={selected[resource._id]!.accessName}
                      onChange={(e) =>
                        update(resource._id, { accessName: e.target.value })
                      }
                      placeholder="CLERK_SECRET_KEY"
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {saveError && (
        <p role="alert" className="error-banner">
          {saveError}
        </p>
      )}
      <div className="application-links-pagination">
        {pending && <span className="unsaved-indicator">Unsaved links</span>}
        <span>{filtered.length} resources</span>
        {pages > 1 && (
          <div>
            <button
              disabled={current === 0}
              onClick={() => setPage(current - 1)}
            >
              Previous
            </button>
            <span>
              {" "}
              {current + 1} / {pages}{" "}
            </span>
            <button
              disabled={current + 1 >= pages}
              onClick={() => setPage(current + 1)}
            >
              Next
            </button>
          </div>
        )}
        <button
          className="primary-button"
          disabled={
            disabled ||
            busy ||
            Object.values(selected).some(
              (l) => !/^[A-Z][A-Z0-9_]{0,127}$/.test(l.accessName),
            )
          }
          onClick={async () => {
            setBusy(true);
            setSaveError("");
            try {
              await onSave(Object.values(selected));
            } catch {
              setSaveError(
                "Could not save links. Your changes are retained. Check the error before retrying.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Saving…" : "Save links"}
        </button>
      </div>
    </>
  );
}
export function StaticVaultConsole({
  account,
  initialPath = "/console/runtime",
}: {
  account?: React.ReactNode;
  initialPath?: string;
}) {
  const navigation = useConsoleNavigation(initialPath);
  const { route, navigate, markDirty } = navigation;
  const dirtyAreas = useRef(new Set<string>());
  const [, refreshDirty] = useState(0);
  const markArea = useCallback(
    (area: string, value: boolean) => {
      const before = dirtyAreas.current.has(area);
      if (value) dirtyAreas.current.add(area);
      else dirtyAreas.current.delete(area);
      markDirty(dirtyAreas.current.size > 0);
      if (before !== value) refreshDirty((revision) => revision + 1);
    },
    [markDirty],
  );
  useEffect(() => {
    dirtyAreas.current.clear();
  }, [navigation.path.split("#")[0]]);
  const { section: view, ownerType, ownerId, application } = route;
  const [listSearch, setListSearch] = useState("");
  const [listPage, setListPage] = useState(0);
  const [model, setModel] = useState<any>();
  const [resources, setResources] = useState<Resource[]>([]);
  const [links, setLinks] = useState<Link[]>([]);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [access, setAccess] = useState<any>({});
  const [consent, setConsent] = useState<any>();
  const [epoch, setEpoch] = useState(0);
  const [refreshEpoch, setRefreshEpoch] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    setMenuOpen(false);
  }, [navigation.path]);
  const requestSequence = useRef(0);
  const loadedScope = useRef("");
  const draftActive = useRef(false);
  draftActive.current = navigation.dirty;
  const currentScope = useRef("");
  currentScope.current = ownerType + "/" + ownerId + "/" + application;
  const call = useCallback(
    async (
      path: string,
      method = "GET",
      body?: unknown,
      override?: { ownerType: string; ownerId: string },
    ) => {
      const query = new URLSearchParams({
        environment: "development",
        ownerType: override?.ownerType ?? ownerType,
        ownerId: override?.ownerId ?? ownerId,
      });
      const [pathname, extra] = path.split("?");
      if (extra)
        for (const [key, value] of new URLSearchParams(extra))
          query.set(key, value);
      const response = await fetch("/api/vault-v2/" + pathname + "?" + query, {
        method,
        headers: { "content-type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok)
        throw Error(
          response.status === 403
            ? "Tenant approval or permission is required."
            : response.status === 409
              ? "This record changed. Your draft is retained. Reload the saved version before retrying."
              : "Vault request failed. Check the saved state before retrying.",
        );
      return response.headers.get("content-type")?.includes("application/json")
        ? response.json()
        : response.text();
    },
    [ownerType, ownerId],
  );
  const reload = useCallback(async () => {
    const requestedScope = ownerType + "/" + ownerId + "/" + application;
    if (requestedScope !== currentScope.current) return;
    const sequence = ++requestSequence.current;
    const current = () =>
      sequence === requestSequence.current &&
      requestedScope === currentScope.current;
    setLoading(true);
    setError("");
    if (loadedScope.current !== requestedScope) {
      setAccess({});
      setResources([]);
      setLinks([]);
      setModel(undefined);
      setConsent(undefined);
    }
    try {
      const [catalog, permissions, linked, rows, nextConsent] =
        await Promise.all([
          call("catalog"),
          call("access"),
          call("links/" + encodeURIComponent(application)),
          loadResourceCatalogue<Resource>(call),
          ownerType === "tenant" ? call("consent") : Promise.resolve(undefined),
        ]);
      if (!current()) return;
      setModel(catalog);
      setAccess(permissions);
      setLinks(linked.links);
      setRevision(linked.deployment?.revision ?? 0);
      setResources([
        ...new Map(
          [...rows, ...(linked.sharedResources ?? [])].map((resource) => [
            resource._id,
            resource,
          ]),
        ).values(),
      ]);
      if (!draftActive.current) setEpoch((value) => value + 1);
      setConsent(nextConsent);
      loadedScope.current = requestedScope;
    } catch (cause) {
      if (current()) setError((cause as Error).message);
    } finally {
      if (current()) setLoading(false);
    }
  }, [call, application, ownerType]);
  useEffect(() => {
    if (view !== "architecture") void reload();
  }, [reload, view === "architecture"]);
  useEffect(() => {
    setListSearch("");
    setListPage(0);
    setNotice("");
  }, [view, route.record]);
  async function action(work: () => Promise<unknown>) {
    const startedScope = currentScope.current;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await work();
      if (startedScope !== currentScope.current) return;
      setNotice("Changes saved.");
      await reload();
    } catch (cause) {
      if (startedScope === currentScope.current)
        setError((cause as Error).message);
      throw cause;
    } finally {
      setBusy(false);
    }
  }
  const safeAction = async (work: () => Promise<unknown>) => {
    try {
      await action(work);
    } catch {
      /* The task error is announced above. */
    }
  };
  const href = (patch: Partial<ConsoleRoute>, tab?: string) =>
    consoleHref(route, patch, tab);
  const sectionLabel = {
    runtime: "Runtime configuration",
    applications: "Applications",
    keys: "Keys",
    secrets: "Secrets",
    architecture: "Architecture",
  }[view];
  const isOwner =
    (view === "applications" || view === "runtime") &&
    route.record &&
    route.record !== "new";
  const isNew = route.record === "new";
  const selectedResource =
    (view === "keys" || view === "secrets") && route.record && !isNew
      ? resources.find((resource) => resource._id === route.record)
      : undefined;
  const owner =
    ownerType === "application"
      ? model?.applications?.find((row: any) => row._id === ownerId)
      : model?.tenants?.find((row: any) => row._id === ownerId);
  const title = isNew
    ? view === "applications"
      ? "Create application"
      : route.task === "integration"
        ? "Create integration"
        : view === "keys"
          ? "Create encryption key"
          : "Create resource"
    : isOwner
      ? applicationName(owner ?? { _id: ownerId })
      : (selectedResource?.name ?? sectionLabel);
  useDocumentTitle(
    view === "architecture" || isOwner || selectedResource
      ? undefined
      : `${title} · Key Vault`,
  );
  function pageLink(
    patch: Partial<ConsoleRoute>,
    label: string,
    tab?: string,
    className = "secondary-button",
  ) {
    return (
      <a className={className} href={href(patch, tab)}>
        {label.startsWith("Create") || label.startsWith("New") ? (
          <PlusIcon aria-hidden="true" />
        ) : label.startsWith("Edit") ? (
          <PencilSquareIcon aria-hidden="true" />
        ) : null}
        {label}
      </a>
    );
  }
  const matching = (row: any) =>
    `${row.name ?? ""} ${row.displayName ?? ""} ${row._id} ${row.description ?? ""}`
      .toLowerCase()
      .includes(listSearch.toLowerCase());
  const collection =
    view === "runtime"
      ? (model?.tenants ?? []).filter(matching)
      : view === "applications"
        ? (model?.applications ?? []).filter(matching)
        : resources.filter(
            (resource) =>
              (view === "keys"
                ? resource.kind === "encryption-key"
                : resource.kind !== "encryption-key") && matching(resource),
          );
  const pages = Math.max(1, Math.ceil(collection.length / 20)),
    page = Math.min(listPage, pages - 1);
  const intercept = (event: React.MouseEvent) => {
    const anchor = (event.target as HTMLElement).closest("a");
    if (
      !anchor ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      anchor.getAttribute("target") === "_blank"
    )
      return;
    const url = new URL(
      anchor.getAttribute("href") ?? "",
      window.location.href,
    );
    if (
      url.origin === window.location.origin &&
      url.pathname.startsWith("/console/")
    ) {
      event.preventDefault();
      if (navigate(url.pathname + url.search + url.hash)) setMenuOpen(false);
    }
  };
  const resourceList = (
    <>
      <div className="workspace-toolbar">
        <div>
          <h2>Resources</h2>
          <p className="muted">
            Open a resource to inspect its version, value permissions and
            access.
          </p>
        </div>
        <div className="workspace-actions">
          {pageLink(
            { section: "secrets", record: "new", task: undefined },
            "Create resource",
            undefined,
            "primary-button",
          )}
          {pageLink(
            { section: "secrets", record: "new", task: "integration" },
            "Create integration",
          )}
        </div>
      </div>
      <ResourceList
        resources={resources}
        editHref={(resource) =>
          href({
            section: resource.kind === "encryption-key" ? "keys" : "secrets",
            record: resource._id,
            task: undefined,
          })
        }
      />
    </>
  );
  const ownerTabs = [
    ...(ownerType === "application" && owner
      ? [
          {
            id: "details",
            label: "Details",
            dirty: dirtyAreas.current.has("details"),
            content: (
              <ApplicationDetails
                owner={owner}
                disabled={!access.canWrite || busy}
                onDirty={(value) => markArea("details", value)}
                onSave={async (input) => {
                  let saved: any;
                  await action(async () => {
                    saved = await call("applications", "PUT", input);
                  });
                  markArea("details", false);
                  return saved;
                }}
              />
            ),
          },
        ]
      : []),
    { id: "resources", label: "Resources", content: resourceList },
    {
      id: "links",
      label: "Resource mappings",
      dirty: dirtyAreas.current.has("links"),
      content: (
        <>
          <h2>Resource mappings</h2>
          <p className="muted">
            Changes affect {application} in this owner scope. Saving links does
            not grant access.
          </p>
          <StaticResourceTable
            key={epoch}
            resources={resources}
            links={links}
            disabled={!access.canWrite || busy}
            onDirty={(value) => markArea("links", value)}
            onSave={async (rows) => {
              await action(() =>
                call("links/" + encodeURIComponent(application), "PUT", {
                  revision,
                  rows,
                }),
              );
              markArea("links", false);
              setEpoch((value) => value + 1);
            }}
          />
        </>
      ),
    },
    ...(ownerType === "tenant"
      ? [
          {
            id: "approval",
            label: "Tenant approval",
            content: consent ? (
              <TenantConsentPanel
                enabled={consent.enabled}
                canManage={consent.canManage}
                onChange={(enabled) =>
                  safeAction(() =>
                    call("consent", "PUT", {
                      revision: consent.revision,
                      enabled,
                    }),
                  )
                }
              />
            ) : (
              <EmptyState title="Approval unavailable" />
            ),
          },
        ]
      : [
          {
            id: "grants",
            label: "Access grants",
            content: (
              <AccessGrants
                ownerId={ownerId}
                grants={model?.grants ?? []}
                access={access}
                call={call}
                action={safeAction}
              />
            ),
          },
        ]),
    {
      id: "instances",
      label: "Runtime instances",
      dirty: dirtyAreas.current.has("instances"),
      content: (
        <KeyRotationPanel
          onDirty={(value) => markArea("instances", value)}
          disabled={ownerType !== "application" || !access.canRotate || busy}
          disabledReason={
            ownerType === "tenant"
              ? "Instance retirement is managed in the consuming application’s settings."
              : !access.canRotate
                ? "Retiring instances requires rotation administration permission."
                : undefined
          }
          instances={(model?.instances ?? []).filter(
            (instance: any) => instance.applicationId === application,
          )}
          onRetire={async (id, confirmation, reason) => {
            await action(() =>
              call(
                "instances/" + encodeURIComponent(id) + "/retire",
                "POST",
                { confirmation, reason },
                { ownerType: "application", ownerId: application },
              ),
            );
            markArea("instances", false);
          }}
        />
      ),
    },
  ];
  return (
    <div
      className="app-shell static-vault-shell"
      data-vault-section={view}
      onClick={intercept}
    >
      {navigation.pending && (
        <DiscardDialog
          onStay={navigation.stay}
          onDiscard={navigation.discard}
        />
      )}
      <aside className={"sidebar " + (menuOpen ? "is-open" : "")}>
        <a
          className="brand"
          href="/console/architecture"
          aria-label="Kick Playr Key Vault home"
        >
          <span className="brand-mark">
            <KeyIcon aria-hidden="true" />
          </span>
          <span>
            KICK PLAYR<small>Key Vault</small>
          </span>
        </a>
        <button
          type="button"
          className="mobile-menu secondary-button"
          aria-expanded={menuOpen}
          aria-controls="vault-navigation"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          Menu
        </button>
        <nav id="vault-navigation" aria-label="Vault sections">
          {(
            [
              { id: "architecture", label: "Architecture", Icon: ShareIcon },
              {
                id: "runtime",
                label: "Runtime configuration",
                Icon: Square2StackIcon,
              },
              {
                id: "applications",
                label: "Applications",
                Icon: Square2StackIcon,
              },
              { id: "keys", label: "Keys", Icon: KeyIcon },
              { id: "secrets", label: "Secrets", Icon: LockClosedIcon },
            ] as const
          ).map(({ id, label, Icon }) => (
            <a
              key={id}
              data-vault-menu={id}
              className={"nav-item " + (view === id ? "active" : "")}
              aria-current={view === id ? "page" : undefined}
              href={href({ section: id, record: undefined, task: undefined })}
            >
              <Icon aria-hidden="true" />
              {label}
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <ShieldCheckIcon aria-hidden="true" />
          <span>Development vault</span>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <ol>
              <li>
                <a href="/console/architecture">Key Vault</a>
              </li>
              <li>
                {isOwner || isNew || route.record ? (
                  pageLink(
                    { record: undefined, task: undefined },
                    sectionLabel,
                    undefined,
                    "",
                  )
                ) : (
                  <span aria-current="page">{sectionLabel}</span>
                )}
              </li>
              {(isOwner || isNew || route.record) && (
                <li aria-current="page">{title}</li>
              )}
            </ol>
          </nav>
          <div className="topbar-right">
            <ThemeSwitcher />
            {account}
          </div>
        </header>
        {view !== "architecture" && (
          <div className="workspace-context" aria-label="Vault scope">
            <span className="status-badge">Development</span>
            <label>
              Resource owner
              <select
                value={ownerType}
                onChange={(event) =>
                  navigate(
                    href({
                      record: undefined,
                      task: undefined,
                      ownerType: event.target.value,
                      ownerId:
                        event.target.value === "application"
                          ? application
                          : (model?.tenants?.[0]?._id ?? "fcrww"),
                    }),
                  )
                }
              >
                <option value="application">Application</option>
                <option value="tenant">Tenant</option>
              </select>
            </label>
            <label>
              {ownerType === "tenant" ? "Owning tenant" : "Owning application"}
              <select
                value={ownerId}
                onChange={(event) =>
                  navigate(
                    href({
                      record: undefined,
                      task: undefined,
                      ownerId: event.target.value,
                      ...(ownerType === "application"
                        ? { application: event.target.value }
                        : {}),
                    }),
                  )
                }
              >
                {!(
                  (ownerType === "application"
                    ? model?.applications
                    : model?.tenants) ?? []
                ).some((row: any) => row._id === ownerId) && (
                  <option value={ownerId}>{ownerId}</option>
                )}
                {(
                  (ownerType === "application"
                    ? model?.applications
                    : model?.tenants) ?? []
                ).map((row: any) => (
                  <option key={row._id} value={row._id}>
                    {applicationName(row)}
                  </option>
                ))}
              </select>
            </label>
            {ownerType === "tenant" && (
              <label>
                Consuming application
                <select
                  value={application}
                  onChange={(event) =>
                    navigate(href({ application: event.target.value }))
                  }
                >
                  {!(model?.applications ?? []).some(
                    (row: any) => row._id === application,
                  ) && <option>{application}</option>}
                  {(model?.applications ?? []).map((row: any) => (
                    <option key={row._id} value={row._id}>
                      {applicationName(row)}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        )}
        <main
          id="main-content"
          className="applications-layout"
          aria-busy={view !== "architecture" && (loading || busy)}
        >
          <div className="page-heading">
            <div>
              <h1>{title}</h1>
              <p className="muted">
                {view === "architecture"
                  ? "Services, infrastructure and settings"
                  : `${ownerType === "tenant" ? "Tenant" : "Application"}: ${ownerId} · ${application}`}
              </p>
            </div>
            <div className="workspace-actions">
              {route.record &&
                pageLink(
                  { record: undefined, task: undefined },
                  "Back to " + sectionLabel.toLowerCase(),
                )}
              {view !== "architecture" && (
                <button
                  type="button"
                  className="secondary-button"
                  disabled={loading || busy}
                  onClick={() => {
                    if (
                      !navigation.dirty ||
                      window.confirm("Discard unsaved changes and reload?")
                    ) {
                      dirtyAreas.current.clear();
                      markDirty(false);
                      void reload().then(() =>
                        setRefreshEpoch((value) => value + 1),
                      );
                    }
                  }}
                  aria-label="Refresh vault metadata"
                  title="Refresh vault metadata"
                >
                  <ArrowPathIcon aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
          {error && (
            <p role="alert" className="error-banner">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="success-banner">
              {notice}
            </p>
          )}
          {view === "architecture" ? (
            <ArchitectureOverview />
          ) : loading && !model ? (
            <p role="status">Loading vault metadata…</p>
          ) : (
            model && (
              <section
                className="panel workspace-content"
                key={
                  view +
                  "/" +
                  (route.record ?? "") +
                  "/" +
                  ownerType +
                  "/" +
                  ownerId +
                  "/" +
                  application +
                  "/" +
                  refreshEpoch
                }
              >
                {!access.canWrite && (
                  <p className="permission-note">
                    Metadata is visible. Editing requires permission and, for
                    tenant resources, tenant approval.
                  </p>
                )}
                {isNew ? (
                  <CreateTask
                    onDirty={markDirty}
                    view={view}
                    integration={route.task === "integration"}
                    ownerType={ownerType}
                    disabled={!access.canWrite || busy}
                    call={call}
                    action={async (work) => {
                      await action(work);
                      markDirty(false);
                    }}
                    onDone={() => {
                      navigate(href({ record: undefined, task: undefined }));
                    }}
                  />
                ) : isOwner ? (
                  <WorkspaceTabs
                    defaultTab="resources"
                    pageTitle={title + " · Key Vault"}
                    label={title + " features"}
                    tabs={ownerTabs}
                  />
                ) : route.record ? (
                  selectedResource ? (
                    <ResourceDetails
                      onDirty={(value) => markArea("sharing", value)}
                      resource={selectedResource}
                      targets={(model?.applications ?? []).filter(
                        (app: any) => app._id !== selectedResource.ownerId,
                      )}
                      canonicalAccessName={
                        links.find(
                          (link) => link.resourceId === selectedResource._id,
                        )?.accessName
                      }
                      canRead={
                        selectedResource.kind === "encryption-key"
                          ? access.canExportKeys
                          : access.canRead
                      }
                      canRotate={access.canRotate}
                      disabled={!access.canWrite || busy}
                      call={call}
                      action={safeAction}
                    />
                  ) : (
                    <EmptyState title="Resource not found">
                      This resource may have moved, or you may not have access
                      in this owner scope.
                    </EmptyState>
                  )
                ) : (
                  <>
                    <div className="workspace-toolbar">
                      <label className="field workspace-search">
                        Search {view === "runtime" ? "tenants" : view}
                        <input
                          type="search"
                          value={listSearch}
                          onChange={(event) => {
                            setListSearch(event.target.value);
                            setListPage(0);
                          }}
                          placeholder="Name, ID or purpose"
                        />
                      </label>
                      <div className="workspace-actions">
                        {view === "applications" &&
                          pageLink(
                            { record: "new", task: undefined },
                            "New application",
                            undefined,
                            "primary-button",
                          )}
                        {view === "keys" && ownerType === "application" ? (
                          <p className="permission-note">
                            Application encryption keys are provisioned by the
                            deployment operator.
                          </p>
                        ) : (
                          (view === "keys" || view === "secrets") &&
                          pageLink(
                            { record: "new", task: undefined },
                            "Create resource",
                            undefined,
                            "primary-button",
                          )
                        )}
                        {view === "secrets" &&
                          pageLink(
                            { record: "new", task: "integration" },
                            "Create integration",
                          )}
                      </div>
                    </div>
                    {!collection.length ? (
                      <EmptyState
                        title={
                          listSearch
                            ? "No matching records"
                            : "No records in this scope"
                        }
                      >
                        {listSearch
                          ? "Try another name or clear the search."
                          : "Choose another owner or create a resource if you have permission."}
                      </EmptyState>
                    ) : view === "keys" || view === "secrets" ? (
                      <ResourceList
                        resources={collection.slice(page * 20, page * 20 + 20)}
                        editHref={(resource) =>
                          href({ record: resource._id, task: undefined })
                        }
                      />
                    ) : (
                      <div
                        className="workspace-table-scroll"
                        role="region"
                        aria-label={sectionLabel + " list"}
                        tabIndex={0}
                      >
                        <table className="applications-catalog-table workspace-action-table">
                          <thead>
                            <tr>
                              <th scope="col">
                                {view === "runtime" ? "Tenant" : "Application"}
                              </th>
                              <th scope="col">Description / assignments</th>
                              <th scope="col">Status</th>
                              <th scope="col">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {collection
                              .slice(page * 20, page * 20 + 20)
                              .map((row: any) => (
                                <tr key={row._id}>
                                  <th scope="row">
                                    {applicationName(row)}
                                    <small className="vault-slug">
                                      {row._id}
                                    </small>
                                  </th>
                                  <td>
                                    {view === "runtime"
                                      ? (model.assignments ?? [])
                                          .filter(
                                            (assignment: any) =>
                                              assignment.tenantId === row._id &&
                                              assignment.enabled,
                                          )
                                          .map(
                                            (assignment: any) =>
                                              assignment.applicationId,
                                          )
                                          .join(", ") ||
                                        "No applications assigned"
                                      : row.description || "No description"}
                                  </td>
                                  <td>
                                    <span className="status-badge">
                                      {row.enabled === false
                                        ? "Inactive"
                                        : "Configured"}
                                    </span>
                                  </td>
                                  <td>
                                    {pageLink(
                                      {
                                        record: row._id,
                                        task: undefined,
                                        ownerType:
                                          view === "runtime"
                                            ? "tenant"
                                            : "application",
                                        ownerId: row._id,
                                        ...(view === "applications"
                                          ? { application: row._id }
                                          : {
                                              application:
                                                (model.assignments ?? []).find(
                                                  (assignment: any) =>
                                                    assignment.tenantId ===
                                                      row._id &&
                                                    assignment.enabled,
                                                )?.applicationId ?? application,
                                            }),
                                      },
                                      view === "runtime"
                                        ? "Open tenant"
                                        : "Edit application",
                                    )}
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    <div className="application-links-pagination">
                      <span>
                        {collection.length} records · Page {page + 1} of {pages}
                      </span>
                      <div className="workspace-actions">
                        <button
                          type="button"
                          disabled={page === 0}
                          onClick={() => setListPage(page - 1)}
                        >
                          Previous
                        </button>
                        <button
                          type="button"
                          disabled={page + 1 >= pages}
                          onClick={() => setListPage(page + 1)}
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </section>
            )
          )}
        </main>
      </div>
    </div>
  );
}
function ApplicationDetails({
  owner,
  disabled,
  onDirty,
  onSave,
}: {
  owner: {
    _id: string;
    name?: string;
    displayName?: string;
    description?: string;
    revision?: number;
  };
  disabled: boolean;
  onDirty: (value: boolean) => void;
  onSave: (input: {
    id: string;
    name: string;
    description: string;
    revision: number;
  }) => Promise<any>;
}) {
  const [name, setName] = useState(applicationName(owner));
  const [description, setDescription] = useState(owner.description ?? "");
  const [baseline, setBaseline] = useState({
    name: applicationName(owner),
    description: owner.description ?? "",
    revision: owner.revision ?? 0,
  });
  const [error, setError] = useState("");
  const pending =
    name !== baseline.name || description !== baseline.description;
  useEffect(() => {
    onDirty(pending);
  }, [pending]);
  return (
    <form
      className="workspace-stack"
      onSubmit={async (event) => {
        event.preventDefault();
        setError("");
        try {
          const saved = await onSave({
            id: owner._id,
            name,
            description,
            revision: baseline.revision,
          });
          setBaseline({
            name: saved.name,
            description: saved.description,
            revision: saved.revision,
          });
          setName(saved.name);
          setDescription(saved.description);
        } catch {
          setError(
            "Could not save application details. Your draft is retained. Reload to inspect the current revision before retrying.",
          );
        }
      }}
    >
      <h2>Application details</h2>
      <p className="muted">
        Edit the display name and description. Resource mappings and grants have
        separate actions.
      </p>
      <div className="workspace-form-grid">
        <label>
          Application slug
          <input value={owner._id} readOnly />
        </label>
        <label>
          Application name
          <input
            value={name}
            disabled={disabled}
            maxLength={128}
            required
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label className="field-wide">
          Description
          <textarea
            value={description}
            disabled={disabled}
            rows={3}
            maxLength={1000}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
      </div>
      {error && (
        <p role="alert" className="error-banner">
          {error}
        </p>
      )}
      <div className="workspace-actions">
        {pending && <span>Unsaved details</span>}
        <button
          type="submit"
          className="primary-button"
          disabled={disabled || !pending}
        >
          <CheckIcon aria-hidden="true" />
          Save application details
        </button>
      </div>
    </form>
  );
}
function ResourceList({
  resources,
  editHref,
}: {
  resources: Resource[];
  editHref: (resource: Resource) => string;
}) {
  if (!resources.length)
    return <EmptyState title="No resources in this scope" />;
  return (
    <div
      className="workspace-table-scroll"
      role="region"
      aria-label="Resources"
      tabIndex={0}
    >
      <table className="applications-catalog-table workspace-action-table">
        <thead>
          <tr>
            <th scope="col">Resource</th>
            <th scope="col">Kind</th>
            <th scope="col">Version</th>
            <th scope="col">Status</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {resources.map((resource) => (
            <tr key={resource._id}>
              <th scope="row">
                {resource.name}
                <small className="vault-slug">{resource._id}</small>
              </th>
              <td>{resource.kind}</td>
              <td>{resource.currentVersionNumber}</td>
              <td>
                <span className="status-badge">
                  {resource.enabled === false ? "Disabled" : "Enabled"}
                </span>
                {resource.custody === "workload-only" && (
                  <span className="status-badge">Workload-only</span>
                )}
              </td>
              <td>
                <a
                  className="secondary-button"
                  href={editHref(resource)}
                  title={"Edit " + resource.name}
                  aria-label={"Edit " + resource.name}
                >
                  <PencilSquareIcon aria-hidden="true" />
                  <span className="sr-only">Edit resource {resource.name}</span>
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function AccessGrants({
  ownerId,
  grants,
  access,
  call,
  action,
}: {
  ownerId: string;
  grants: any[];
  access: any;
  call: any;
  action: (work: () => Promise<unknown>) => Promise<void>;
}) {
  const rows = grants.filter(
    (grant) =>
      grant.applicationId === ownerId && grant.grantClass === "application",
  );
  return (
    <div className="workspace-stack">
      <h2>Application access grants</h2>
      <p>
        Credentials go only to the configured deployment channel. This page
        shows metadata.
      </p>
      {!access.grantDeliveryAvailable && (
        <p className="permission-note">
          Grant delivery must be configured by the deployment operator.
        </p>
      )}
      <div>
        <button
          type="button"
          className="primary-button"
          disabled={
            !access.canManageGrants ||
            !access.grantDeliveryAvailable ||
            rows.some((grant) => grant.enabled)
          }
          onClick={() => {
            if (
              window.confirm(
                "Issue an access grant for " +
                  ownerId +
                  "? This authorizes the application through its configured deployment channel.",
              )
            )
              void action(() =>
                call(
                  "applications/" + encodeURIComponent(ownerId) + "/grants",
                  "POST",
                ),
              );
          }}
        >
          Issue application grant
        </button>
      </div>
      {!rows.length && <EmptyState title="No application grants" />}
      {rows.map((grant) => (
        <div className="workspace-resource-row" key={grant._id}>
          <div>
            <code>{grant._id}</code>
            <p>
              {grant.enabled ? "Active" : "Inactive"} · revision{" "}
              {grant.revision}
            </p>
          </div>
          <div className="workspace-actions">
            <button
              type="button"
              disabled={
                !access.canManageGrants ||
                !access.grantDeliveryAvailable ||
                !grant.enabled
              }
              onClick={() => {
                if (
                  window.confirm(
                    "Rotate this application grant? Install the new deployment credential before the next background check.",
                  )
                )
                  void action(() =>
                    call("grants/" + grant._id + "/rotate", "POST", {
                      revision: grant.revision,
                    }),
                  );
              }}
            >
              Rotate grant
            </button>
            <button
              type="button"
              className="danger-button"
              disabled={
                !access.canManageGrants ||
                !access.grantDeliveryAvailable ||
                !grant.enabled
              }
              onClick={() => {
                if (
                  window.confirm(
                    "Revoke this application grant? The application will lose access at its next background check.",
                  )
                )
                  void action(() =>
                    call("grants/" + grant._id, "DELETE", {
                      revision: grant.revision,
                    }),
                  );
              }}
            >
              Revoke grant
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
function CreateTask({
  view,
  integration,
  ownerType,
  disabled,
  call,
  action,
  onDone,
  onDirty,
}: {
  onDirty: (dirty: boolean) => void;
  view: string;
  integration: boolean;
  ownerType: string;
  disabled: boolean;
  call: any;
  action: (work: () => Promise<unknown>) => Promise<void>;
  onDone: () => void;
}) {
  const [kind, setKind] = useState("");
  const [schema, setSchema] = useState<any>();
  const [name, setName] = useState("");
  const [schemaError, setSchemaError] = useState("");
  const sequence = useRef(0);
  const schemaId =
    "builtin:" + kind + (["email", "pingen"].includes(kind) ? "@2" : "@1");
  if (view === "keys" && ownerType === "application")
    return (
      <EmptyState title="Application key provisioning">
        Application encryption keys are provisioned by the deployment operator.
        Choose a tenant owner to create a tenant encryption key.
      </EmptyState>
    );
  if (integration)
    return (
      <div className="workspace-stack" onChangeCapture={() => onDirty(true)}>
        <h2>Integration details</h2>
        <div className="workspace-form-grid">
          <label>
            Integration type
            <select
              value={kind}
              onChange={async (event) => {
                const next = event.target.value,
                  id = ++sequence.current;
                setKind(next);
                setSchema(undefined);
                setSchemaError("");
                if (!next) return;
                try {
                  const result = await call(
                    "schemas/" +
                      encodeURIComponent(
                        "builtin:" +
                          next +
                          (["email", "pingen"].includes(next) ? "@2" : "@1"),
                      ),
                  );
                  if (id === sequence.current) setSchema(result);
                } catch {
                  if (id === sequence.current)
                    setSchemaError(
                      "Could not load integration fields. Choose the type again to retry.",
                    );
                }
              }}
            >
              <option value="">Choose integration type</option>
              {["bexio", "dropbox", "pingen", "email"].map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </label>
          <label>
            Integration name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Bexio Accounting"
            />
          </label>
        </div>
        {schemaError && <p role="alert">{schemaError}</p>}
        {schema && (
          <IntegrationEditor
            key={kind}
            schema={schema}
            disabled={disabled}
            canSubmit={!!name.trim()}
            submitHint={
              !name.trim()
                ? "Enter an integration name before saving."
                : undefined
            }
            onSave={async (value) => {
              await action(() =>
                call("resources", "POST", {
                  name,
                  kind: "integration",
                  schemaIdentity: schemaId,
                  value,
                }),
              );
              onDone();
            }}
          />
        )}
      </div>
    );
  return (
    <form
      className="workspace-stack"
      onChangeCapture={() => onDirty(true)}
      onSubmit={async (event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        try {
          await action(() =>
            view === "applications"
              ? call(
                  "applications",
                  "PUT",
                  {
                    id: String(data.get("id")),
                    name: String(data.get("name")),
                    description: String(data.get("description")),
                    revision: 0,
                  },
                  { ownerType: "application", ownerId: String(data.get("id")) },
                )
              : call("resources", "POST", {
                  name: String(data.get("name")),
                  kind: String(data.get("kind")),
                  valueFormat: String(data.get("format")),
                  value: String(data.get("value")),
                }),
          );
          onDone();
        } catch {
          /* Preserve all entered fields after a rejected write. */
        }
      }}
    >
      <h2>
        {view === "applications" ? "Application details" : "Resource details"}
      </h2>
      <div className="workspace-form-grid">
        {view === "applications" && (
          <label>
            Application slug
            <input
              name="id"
              placeholder="club-api"
              pattern="[a-z][a-z0-9-]*"
              required
              disabled={disabled}
            />
          </label>
        )}
        <label>
          {view === "applications" ? "Application name" : "Resource purpose"}
          <input
            name="name"
            required
            disabled={disabled}
            placeholder={
              view === "applications" ? "Club API" : "Database credentials"
            }
          />
        </label>
        {view === "applications" ? (
          <label className="field-wide">
            Description
            <input
              name="description"
              placeholder="Purpose and usage"
              disabled={disabled}
            />
          </label>
        ) : (
          <>
            <label>
              Resource kind
              <select
                name="kind"
                defaultValue={view === "keys" ? "encryption-key" : "secret"}
                disabled={disabled}
              >
                {view === "keys" ? (
                  <option value="encryption-key">256-bit encryption key</option>
                ) : (
                  <option value="secret">Secret</option>
                )}
              </select>
            </label>
            <label>
              Value format
              <select
                name="format"
                disabled={disabled}
                defaultValue={view === "keys" ? "hex64" : "text"}
              >
                {view !== "keys" && (
                  <>
                    <option value="text">Plain text</option>
                    <option value="base64">Base64</option>
                  </>
                )}
                <option value="hex64">64 hexadecimal characters</option>
              </select>
            </label>
            <label className="field-wide">
              Value
              <input
                name="value"
                pattern={view === "keys" ? "[0-9a-fA-F]{64}" : undefined}
                aria-describedby={
                  view === "keys" ? "encryption-key-format" : undefined
                }
                type="password"
                autoComplete="off"
                required
                disabled={disabled}
              />
            </label>
          </>
        )}
      </div>
      {view === "keys" && (
        <p id="encryption-key-format">
          Enter exactly 64 hexadecimal characters (32 bytes). Values remain
          masked.
        </p>
      )}
      {ownerType === "application" && view !== "applications" && (
        <p>
          Application encryption keys and database credentials are provisioned
          through the deployment operator.
        </p>
      )}
      <div className="workspace-actions">
        <button className="primary-button" disabled={disabled}>
          {view === "applications" ? "Create application" : "Create resource"}
        </button>
        <button type="button" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}
export function ResourceDetails({
  resource,
  canRead,
  canRotate,
  disabled,
  call,
  action,
  targets = [],
  canonicalAccessName = "",
  onDirty,
}: {
  onDirty?: (dirty: boolean) => void;
  resource: Resource;
  targets?: { _id: string; name?: string; displayName?: string }[];
  canonicalAccessName?: string;
  canRead: boolean;
  canRotate: boolean;
  disabled: boolean;
  call: (
    path: string,
    method?: string,
    body?: unknown,
    override?: { ownerType: string; ownerId: string },
  ) => Promise<any>;
  action: (work: () => Promise<unknown>) => Promise<void>;
}) {
  const [shareTarget, setShareTarget] = useState("");
  const [shareAccess, setShareAccess] = useState(canonicalAccessName);
  const sharingDirty =
    shareTarget !== "" || shareAccess !== canonicalAccessName;
  useEffect(() => {
    onDirty?.(sharingDirty);
  }, [sharingDirty]);
  const [value, setValue] = useState<string>();
  const [readError, setReadError] = useState("");
  const [reading, setReading] = useState(false);
  const [rotationStatus, setRotationStatus] = useState<{
    rotations: { _id: string; state: string; newVersionId: string }[];
    participants: {
      rotationId: string;
      acknowledged: boolean;
      retired: boolean;
      instanceId: string;
    }[];
  }>();
  const readSequence = useRef(0);
  const workloadOnly = resource.custody === "workload-only";
  useEffect(() => {
    setValue(undefined);
  }, [resource._id, resource.currentVersionId, resource.custody]);
  useEffect(() => {
    const hide = () => {
      readSequence.current++;
      setValue(undefined);
    };
    window.addEventListener("hashchange", hide);
    window.addEventListener("popstate", hide);
    window.addEventListener("pagehide", hide);
    return () => {
      window.removeEventListener("hashchange", hide);
      window.removeEventListener("popstate", hide);
      window.removeEventListener("pagehide", hide);
    };
  }, []);
  async function read(work: () => Promise<void>) {
    setReading(true);
    setReadError("");
    try {
      await work();
    } catch {
      setReadError(
        "Could not load this information. Check your permission and retry.",
      );
    } finally {
      setReading(false);
    }
  }
  return (
    <div className="workspace-stack">
      <div className="workspace-metadata">
        <div>
          <span className="muted">Resource ID</span>
          <code>{resource._id}</code>
        </div>
        <div>
          <span className="muted">Current version</span>
          <span>Version: {resource.currentVersionId}</span>
        </div>
        <div>
          <span className="muted">Status</span>
          <span className="status-badge">
            {resource.enabled === false ? "Disabled" : "Enabled"}
          </span>
        </div>
        {resource.ownerType === "application" && (
          <div>
            <span className="muted">Owning application</span>
            <span>{resource.ownerId}</span>
          </div>
        )}
      </div>
      {workloadOnly && (
        <p className="permission-note" role="note">
          Workload-only: applications can load this resource. Values and changes
          use the deployment operator path.
        </p>
      )}
      {readError && (
        <p role="alert" className="error-banner">
          {readError}
        </p>
      )}
      <WorkspaceTabs
        pageTitle={resource.name + " · Key Vault"}
        label="Resource features"
        tabs={[
          {
            id: "value",
            label: "Value",
            content: (
              <div className="workspace-stack">
                <h2>Protected value</h2>
                <p>
                  Values stay masked until explicitly revealed. Leaving this tab
                  clears the revealed value.
                </p>
                <div className="workspace-actions">
                  <button
                    type="button"
                    disabled={!canRead || workloadOnly || reading}
                    onClick={() =>
                      void read(async () => {
                        const sequence = ++readSequence.current;
                        const result = await call(
                          "resources/" +
                            encodeURIComponent(resource._id) +
                            "/reveal/" +
                            encodeURIComponent(resource.currentVersionId),
                          "POST",
                        );
                        if (sequence === readSequence.current)
                          setValue(
                            typeof result === "string"
                              ? result
                              : JSON.stringify(result),
                          );
                      })
                    }
                  >
                    <EyeIcon aria-hidden="true" />
                    Reveal value
                  </button>
                  {value !== undefined && (
                    <button type="button" onClick={() => setValue(undefined)}>
                      <EyeSlashIcon aria-hidden="true" />
                      Hide value
                    </button>
                  )}
                </div>
                {value !== undefined && !workloadOnly && (
                  <pre className="revealed-value">{value}</pre>
                )}
                {!canRead && (
                  <p className="muted">
                    Your current permission does not allow revealing this value.
                  </p>
                )}
              </div>
            ),
          },
          ...(resource.ownerType === "application" && targets.length
            ? [
                {
                  id: "sharing",
                  label: "Application links",
                  dirty: sharingDirty,
                  content: (
                    <div className="workspace-stack">
                      <h2>Link to another application</h2>
                      <p>
                        Applications share this resource and version history
                        using the same ENV name. This does not grant additional
                        permissions.
                      </p>
                      <div className="workspace-form-grid">
                        <label>
                          Application
                          <select
                            value={shareTarget}
                            disabled={disabled}
                            onChange={(event) =>
                              setShareTarget(event.target.value)
                            }
                          >
                            <option value="">Choose application</option>
                            {targets.map((target) => (
                              <option key={target._id} value={target._id}>
                                {applicationName(target)}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          ENV name
                          <input
                            value={shareAccess}
                            disabled={disabled}
                            onChange={(event) =>
                              setShareAccess(event.target.value)
                            }
                            placeholder="SHARED_SECRET"
                          />
                        </label>
                      </div>
                      <div>
                        <button
                          type="button"
                          className="primary-button"
                          disabled={
                            disabled ||
                            !shareTarget ||
                            !/^[A-Z][A-Z0-9_]{0,127}$/.test(shareAccess)
                          }
                          onClick={() =>
                            void action(() =>
                              call(
                                "links/" + encodeURIComponent(shareTarget),
                                "POST",
                                {
                                  resourceId: resource._id,
                                  accessName: shareAccess,
                                  versionPolicy: "latest",
                                },
                                {
                                  ownerType: "application",
                                  ownerId: resource.ownerId!,
                                },
                              ),
                            )
                          }
                        >
                          <LinkIcon aria-hidden="true" />
                          Link shared resource
                        </button>
                      </div>
                    </div>
                  ),
                },
              ]
            : []),
          ...(resource.kind === "encryption-key"
            ? [
                {
                  id: "rotation",
                  label: "Key rotation",
                  content: (
                    <div className="workspace-stack">
                      <h2>Key rotation</h2>
                      <p>
                        Prepare a version, wait for all consumers to acknowledge
                        it, then explicitly activate.
                      </p>
                      <div className="workspace-actions">
                        <button
                          type="button"
                          className="primary-button"
                          disabled={!canRotate || workloadOnly}
                          onClick={() => {
                            if (
                              window.confirm(
                                "Prepare a new key version for " +
                                  resource.name +
                                  "?",
                              )
                            )
                              void action(() =>
                                call(
                                  "resources/" +
                                    encodeURIComponent(resource._id) +
                                    "/rotations",
                                  "POST",
                                  { revision: resource.revision },
                                ),
                              );
                          }}
                        >
                          Prepare new key version
                        </button>
                        <button
                          type="button"
                          disabled={reading}
                          onClick={() =>
                            void read(async () =>
                              setRotationStatus(
                                await call(
                                  "resources/" +
                                    encodeURIComponent(resource._id) +
                                    "/rotations",
                                ),
                              ),
                            )
                          }
                        >
                          <ArrowPathIcon aria-hidden="true" />
                          Refresh rotation status
                        </button>
                      </div>
                      {rotationStatus?.rotations.map((job) => (
                        <div className="workspace-resource-row" key={job._id}>
                          <div>
                            <strong>{job.state}</strong>
                            <p>New version: {job.newVersionId}</p>
                            <p>
                              Waiting:{" "}
                              {rotationStatus.participants
                                .filter(
                                  (participant) =>
                                    participant.rotationId === job._id &&
                                    !participant.acknowledged &&
                                    !participant.retired,
                                )
                                .map((participant) => participant.instanceId)
                                .join(", ") || "No missing acknowledgements"}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={
                              !canRotate ||
                              workloadOnly ||
                              job.state !== "prepared" ||
                              rotationStatus.participants.some(
                                (participant) =>
                                  participant.rotationId === job._id &&
                                  !participant.acknowledged &&
                                  !participant.retired,
                              )
                            }
                            onClick={() => {
                              if (
                                window.confirm(
                                  "Activate the acknowledged version for " +
                                    resource.name +
                                    "?",
                                )
                              )
                                void action(() =>
                                  call(
                                    "rotations/" +
                                      encodeURIComponent(job._id) +
                                      "/activate",
                                    "POST",
                                  ),
                                );
                            }}
                          >
                            Activate acknowledged version
                          </button>
                        </div>
                      ))}
                      <p className="muted">
                        Index/control keys and captured Clerk keys require
                        verified application-side migration or a coordinated
                        maintenance window.
                      </p>
                    </div>
                  ),
                },
              ]
            : []),
          {
            id: "access",
            label: "Access & deletion",
            content: (
              <div className="workspace-stack">
                <h2>Resource access</h2>
                <p>
                  Revoking access stops consumers from loading this resource.
                  Deletion is permanent and blocked while the resource is
                  linked.
                </p>
                <div className="workspace-actions">
                  <button
                    type="button"
                    className={
                      resource.enabled === false
                        ? "secondary-button"
                        : "danger-button"
                    }
                    disabled={disabled || workloadOnly}
                    onClick={() => {
                      if (
                        window.confirm(
                          (resource.enabled === false
                            ? "Enable "
                            : "Revoke access to ") +
                            resource.name +
                            "?",
                        )
                      )
                        void action(() =>
                          call(
                            "resources/" +
                              encodeURIComponent(resource._id) +
                              "/enabled",
                            "PUT",
                            {
                              revision: resource.revision,
                              enabled: resource.enabled === false,
                            },
                          ),
                        );
                    }}
                  >
                    <ShieldCheckIcon aria-hidden="true" />
                    {resource.enabled === false
                      ? "Enable resource"
                      : "Revoke resource access"}
                  </button>
                  <button
                    type="button"
                    className="danger-button"
                    disabled={
                      disabled ||
                      workloadOnly ||
                      resource.kind === "encryption-key"
                    }
                    onClick={() => {
                      const confirmation = window.prompt(
                        `Delete ${resource.name}? Type its name. Deletion is blocked while linked.`,
                      );
                      if (confirmation === resource.name)
                        void action(() =>
                          call(
                            "resources/" + encodeURIComponent(resource._id),
                            "DELETE",
                            { revision: resource.revision, confirmation },
                          ),
                        );
                    }}
                  >
                    <TrashIcon aria-hidden="true" />
                    Delete unused resource
                  </button>
                </div>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
