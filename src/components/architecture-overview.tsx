"use client";
import React from "react";
import {
  ArrowTopRightOnSquareIcon,
  AdjustmentsHorizontalIcon,
} from "@heroicons/react/24/outline";
import { WorkspaceTabs } from "./workspace-ui";
import { consoleHref, type ConsoleRoute } from "../lib/console-route";

const base: ConsoleRoute = {
  section: "architecture",
  ownerType: "application",
  ownerId: "vault-app",
  application: "vault-app",
};
const appSettings = (application: string, tab = "links") =>
  consoleHref(
    base,
    {
      section: "applications",
      record: application,
      ownerType: "application",
      ownerId: application,
      application,
    },
    tab,
  );
const tenantSettings = (tab = "resources") =>
  consoleHref(
    base,
    {
      section: "runtime",
      record: "fcrww",
      ownerType: "tenant",
      ownerId: "fcrww",
      application: "club-api",
    },
    tab,
  );
const components = [
  {
    id: "club-app",
    label: "Club APP",
    port: ":4311",
    x: 36,
    y: 94,
    href: appSettings("club-app"),
    description: "Frontend; calls the authenticated Club ingress.",
  },
  {
    id: "club-ingress",
    label: "Authenticated ingress",
    port: ":4313",
    x: 36,
    y: 192,
    href: appSettings("club-api"),
    description: "Owned by Club API; receives authenticated requests.",
  },
  {
    id: "club-api",
    label: "Club API",
    port: ":4312",
    x: 36,
    y: 290,
    href: appSettings("club-api"),
    description: "Business API; uses tenant/control databases and Redis.",
  },
  {
    id: "explorer-app",
    label: "Explorer APP",
    port: ":3002",
    x: 386,
    y: 94,
    href: appSettings("explorer-app"),
    description:
      "Global Explorer; loads static settings and administers Vault.",
  },
  {
    id: "tenant-explorer",
    label: "FCRWW Explorer APP",
    port: ":3002",
    x: 386,
    y: 192,
    href: tenantSettings("approval"),
    description:
      "Tenant/club administration in Explorer; same process, tenant hostname.",
  },
  {
    id: "explorer-api",
    label: "Explorer API",
    port: ":3003",
    x: 386,
    y: 290,
    href: appSettings("explorer-api"),
    description:
      "Tenant administration, control data and Club OAuth completion.",
  },
  {
    id: "vault-app",
    label: "Vault APP",
    port: ":4001",
    x: 736,
    y: 94,
    href: appSettings("vault-app"),
    description: "This console; shares the global Explorer sign-in realm.",
  },
  {
    id: "vault-api",
    label: "Vault API",
    port: ":4000",
    x: 736,
    y: 290,
    href: "/console/architecture#bootstrap",
    description:
      "Root service; its master key and database connection stay outside Vault.",
  },
];
const stores = [
  {
    id: "tenant-db",
    label: "fcrww-kick-playr",
    detail: "Tenant data",
    x: 36,
    y: 470,
    href: tenantSettings(),
    description:
      "Business data, configuration and encrypted runtime integration credentials.",
  },
  {
    id: "control-db",
    label: "control-kick-playr",
    detail: "Control data",
    x: 286,
    y: 470,
    href: appSettings("explorer-api"),
    description:
      "Tenant definitions, runtime authority and authorization metadata.",
  },
  {
    id: "vault-db",
    label: "key-vault-kick-playr",
    detail: "Vault data",
    x: 536,
    y: 470,
    href: "/console/architecture#bootstrap",
    description:
      "Encrypted static resources, versions, grants, links, consent and rotations.",
  },
  {
    id: "redis",
    label: "Redis",
    detail: "Runtime cache",
    x: 786,
    y: 470,
    href: tenantSettings(),
    description: "Club API caching; MongoDB remains authoritative.",
  },
  {
    id: "global-users",
    label: "Global user store",
    detail: "Explorer + Vault APP",
    x: 161,
    y: 584,
    href: appSettings("explorer-app"),
    description:
      "Global Explorer and Vault APP share the global identity realm.",
  },
  {
    id: "tenant-users",
    label: "Tenant user store",
    detail: "Club + tenant administration",
    x: 536,
    y: 584,
    href: appSettings("club-app"),
    description:
      "Club APP and tenant administration use the tenant identity realm.",
  },
];
function GraphNode({
  x,
  y,
  label,
  detail,
  href,
  width = 268,
}: {
  x: number;
  y: number;
  label: string;
  detail: string;
  href: string;
  width?: number;
}) {
  return (
    <a
      href={href}
      role="link"
      tabIndex={0}
      aria-label={`${label}: open settings`}
      className="architecture-node"
    >
      <rect x={x} y={y} width={width} height={68} rx={7} />
      <text x={x + 16} y={y + 26} className="architecture-node-label">
        {label}
      </text>
      <text x={x + 16} y={y + 49} className="architecture-node-detail">
        {detail}
      </text>
      <text x={x + width - 26} y={y + 39} aria-hidden="true">
        ↗
      </text>
    </a>
  );
}
function ArchitectureGraph() {
  return (
    <div
      className="architecture-graph-scroll"
      role="region"
      aria-label="Architecture diagram; scroll horizontally on small screens"
      tabIndex={0}
    >
      <svg
        viewBox="0 0 1050 690"
        className="architecture-graph"
        role="group"
        aria-label="Kick Playr local architecture with settings links"
        aria-describedby="architecture-description"
      >
        <defs>
          <marker
            id="architecture-arrow"
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="4"
            orient="auto"
          >
            <path d="M0,0 L8,4 L0,8 Z" />
          </marker>
        </defs>
        {[
          { x: 20, label: "Club services" },
          { x: 370, label: "Explorer services" },
          { x: 720, label: "Vault services" },
        ].map((group) => (
          <g key={group.label}>
            <rect
              className="architecture-group"
              x={group.x}
              y={28}
              width={300}
              height={352}
              rx={9}
            />
            <text className="architecture-group-label" x={group.x + 16} y={61}>
              {group.label}
            </text>
          </g>
        ))}
        <rect
          className="architecture-group"
          x="20"
          y="414"
          width="1000"
          height="258"
          rx="9"
        />
        <text className="architecture-group-label" x="36" y="445">
          Shared infrastructure & identity
        </text>
        <g
          className="architecture-edges"
          fill="none"
          markerEnd="url(#architecture-arrow)"
        >
          <path d="M170 162 V192" />
          <path d="M170 260 V290" />
          <path d="M520 162 H685 V324 H654" />
          <path d="M520 260 V290" />
          <path d="M386 312 H340 V226 H304" />
          <path d="M100 358 V470" />
          <path d="M170 358 V398 H400 V470" />
          <path d="M230 358 V390 H900 V470" />
          <path d="M450 358 V406 H150 V470" />
          <path d="M520 358 V398 H450 V470" />
          <path d="M830 358 V406 H700 V470" />
          <path d="M800 358 V392 H500 V470" />
        </g>
        <g
          className="architecture-edges architecture-bootstrap-edges"
          fill="none"
          markerEnd="url(#architecture-arrow)"
        >
          <path d="M870 162 V290" />
          <path d="M304 342 H736" />
          <path d="M654 308 H736" />
          <path d="M654 118 H704 V308 H736" />
        </g>
        {components.map((component) => (
          <GraphNode
            key={component.id}
            {...component}
            detail={component.port + " · Settings"}
          />
        ))}
        {stores.map((store) => (
          <GraphNode
            key={store.id}
            {...store}
            width={store.y === 584 ? 340 : 232}
          />
        ))}
      </svg>
    </div>
  );
}
export function ArchitectureOverview() {
  return (
    <section className="panel workspace-stack architecture-overview">
      <p id="architecture-description" className="muted">
        Local development reference from API docs/ARCHITECTURE.md, verified 7
        November 2026. Select a component to open its settings. This map does
        not report live service health.
      </p>
      <WorkspaceTabs
        label="Architecture views"
        pageTitle="Architecture · Key Vault"
        tabs={[
          {
            id: "map",
            label: "System map",
            content: (
              <>
                <div className="architecture-legend">
                  <span>
                    <i aria-hidden="true" />
                    Service / database connection
                  </span>
                  <span>
                    <i className="dashed" aria-hidden="true" />
                    Bootstrap / background refresh
                  </span>
                </div>
                <ArchitectureGraph />
                <p className="muted">
                  Applications have no direct MongoDB connection. Static
                  settings load server-side; browser code receives no Vault
                  grants or server credentials.
                </p>
              </>
            ),
          },
          {
            id: "components",
            label: "Components & settings",
            content: (
              <div
                className="workspace-table-scroll"
                role="region"
                aria-label="Architecture components and settings"
                tabIndex={0}
              >
                <table className="applications-catalog-table architecture-components-table">
                  <thead>
                    <tr>
                      <th scope="col">Component</th>
                      <th scope="col">Responsibility</th>
                      <th scope="col">Settings</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...components, ...stores].map((item) => (
                      <tr key={item.id}>
                        <th scope="row">{item.label}</th>
                        <td>{item.description}</td>
                        <td>
                          <a
                            className="secondary-button"
                            href={item.href}
                            aria-label={`Open ${item.label} settings`}
                            title={`Open ${item.label} settings`}
                          >
                            <AdjustmentsHorizontalIcon aria-hidden="true" />
                            <span className="sr-only">Settings</span>
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ),
          },
          {
            id: "bootstrap",
            label: "Bootstrap & boundaries",
            content: (
              <div className="workspace-stack">
                <h2>Root service configuration</h2>
                <p>
                  Vault API is the root service, not a consumer application. Its
                  startup settings are maintained by the deployment operator
                  outside this console.
                </p>
                <div
                  className="workspace-table-scroll"
                  role="region"
                  aria-label="Vault bootstrap settings"
                  tabIndex={0}
                >
                  <table className="applications-catalog-table">
                    <thead>
                      <tr>
                        <th scope="col">Setting</th>
                        <th scope="col">Purpose</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        [
                          "VAULT_STORAGE_AUTHORITY",
                          "Select the normalized v2 data model.",
                        ],
                        [
                          "VAULT_MASTER_KEY",
                          "Root encryption material, provided outside Vault.",
                        ],
                        [
                          "VAULT_MONGODB_URI",
                          "Root Vault database connection, provided outside Vault.",
                        ],
                        [
                          "VAULT_AUDIT_DESTINATIONS",
                          "Operator-managed audit routing.",
                        ],
                        [
                          "VAULT_DEPLOYMENT_GRANT_DIRECTORY",
                          "Private deployment grant delivery.",
                        ],
                      ].map(([name, purpose]) => (
                        <tr key={name}>
                          <th scope="row">
                            <code>{name}</code>
                          </th>
                          <td>{purpose}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <h2>Ownership & access</h2>
                <ul className="architecture-notes">
                  <li>
                    Only explicitly linked resources are loaded. Tenant
                    assignments do not grant access to all tenant secrets.
                  </li>
                  <li>
                    Static secrets and encryption keys live in Vault; runtime
                    OAuth credentials are encrypted in the tenant database.
                  </li>
                  <li>
                    Global administrators need tenant approval to view or edit
                    tenant values. Workload-only values use the operator path.
                  </li>
                  <li>
                    Consumer configuration is checked during bootstrap and
                    background refresh, not fetched for each business request.
                  </li>
                </ul>
                <div className="workspace-actions">
                  <a
                    className="secondary-button"
                    href={tenantSettings("approval")}
                  >
                    Tenant approval
                  </a>
                  <a
                    className="secondary-button"
                    href={appSettings("vault-app", "grants")}
                  >
                    Application grants
                  </a>
                  <a
                    className="secondary-button"
                    href="http://127.0.0.1:4000/docs"
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ArrowTopRightOnSquareIcon aria-hidden="true" />
                    Vault API documentation
                  </a>
                </div>
              </div>
            ),
          },
        ]}
      />
    </section>
  );
}
