import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { JSDOM } from "jsdom";
const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "http://localhost:4001",
});
Object.assign(globalThis, {
  window: dom.window,
  document: dom.window.document,
  HTMLElement: dom.window.HTMLElement,
  HTMLInputElement: dom.window.HTMLInputElement,
  FormData: dom.window.FormData,
  MutationObserver: dom.window.MutationObserver,
  IS_REACT_ACT_ENVIRONMENT: true,
});
const { render, screen, fireEvent, cleanup, waitFor, within, act } =
  await import("@testing-library/react");
const { StaticVaultConsole } =
  await import("../src/components/static-vault-console");
const originalFetch = globalThis.fetch;
afterEach(() => {
  cleanup();
  globalThis.fetch = originalFetch;
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
});
const rows = [
  {
    _id: "a",
    name: "Database access",
    kind: "secret",
    currentVersionId: "v1",
    currentVersionNumber: 1,
    revision: 1,
  },
  {
    _id: "b",
    name: "Wrapping key",
    kind: "encryption-key",
    currentVersionId: "v1",
    currentVersionNumber: 1,
    revision: 1,
  },
];
function setup(
  path = "/console/runtime",
  rejectWrite = false,
  instances: any[] = [],
) {
  window.history.replaceState(null, "", path);
  const calls: { path: string; method: string; body?: any }[] = [];
  let appName = "Club API",
    appDescription = "Club business API",
    appRevision = 0;
  globalThis.fetch = (async (input: any, init?: RequestInit) => {
    const url = new URL(String(input), "http://localhost:4001"),
      path = url.pathname.replace("/api/vault-v2/", ""),
      method = init?.method ?? "GET";
    calls.push({
      path,
      method,
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
    });
    if (method === "PUT" && path === "applications" && !rejectWrite) {
      const body = JSON.parse(String(init?.body));
      appName = body.name;
      appDescription = body.description;
      appRevision++;
      return Response.json({
        _id: body.id,
        name: appName,
        description: appDescription,
        revision: appRevision,
      });
    }
    if (method !== "GET")
      return rejectWrite
        ? Response.json({}, { status: 409 })
        : Response.json({});
    let value: any = [];
    if (path === "catalog")
      value = {
        applications: [
          { _id: "vault-app", displayName: "Vault APP" },
          {
            _id: "club-api",
            displayName: appName,
            description: appDescription,
            revision: appRevision,
          },
        ],
        tenants: [{ _id: "fcrww", displayName: "FCRWW" }],
        assignments: [
          { applicationId: "club-api", tenantId: "fcrww", enabled: true },
        ],
        grants: [],
        instances,
      };
    if (path === "access")
      value = {
        canWrite: true,
        canRead: false,
        canExportKeys: false,
        canRotate: false,
      };
    if (path.startsWith("links/"))
      value = { links: [], deployment: { revision: 1 } };
    if (path === "resources") value = rows;
    if (path === "consent")
      value = { enabled: false, canManage: false, revision: 0 };
    return Response.json(value);
  }) as typeof fetch;
  const rendered = render(
    <StaticVaultConsole
      initialPath={path}
      account={<span>Account menu</span>}
    />,
  );
  const nav = () =>
    within(screen.getByRole("navigation", { name: "Vault sections" }));
  return { calls, ...rendered, nav };
}
test("collections open dedicated record pages and scope survives section navigation", async () => {
  const { nav, calls } = setup();
  assert.ok(await screen.findByRole("link", { name: "Open tenant" }));
  for (const name of [
    "Architecture",
    "Runtime configuration",
    "Applications",
    "Keys",
    "Secrets",
  ])
    assert.ok(nav().getByRole("link", { name }));
  assert.equal(screen.queryByRole("button", { name: /Expand tenant/ }), null);
  fireEvent.click(screen.getByRole("link", { name: "Open tenant" }));
  await screen.findByRole("heading", { name: "FCRWW", level: 1 });
  assert.match(window.location.pathname, /\/runtime\/fcrww$/);
  assert.equal(
    (screen.getByLabelText("Resource owner") as HTMLSelectElement).value,
    "tenant",
  );
  assert.equal(
    (screen.getByLabelText("Consuming application") as HTMLSelectElement).value,
    "club-api",
  );
  fireEvent.click(nav().getByRole("link", { name: "Keys" }));
  await screen.findByRole("link", { name: "Edit Wrapping key" });
  assert.equal(screen.queryByText("Database access"), null);
  assert.equal(
    (screen.getByLabelText("Owning tenant") as HTMLSelectElement).value,
    "fcrww",
  );
  fireEvent.click(nav().getByRole("link", { name: "Secrets" }));
  assert.ok(await screen.findByRole("link", { name: "Edit Database access" }));
  assert.equal(screen.queryByText("Wrapping key"), null);
  assert.ok(calls.every((call) => call.method === "GET"));
});
test("record and tab deep links restore, keyboard tabs retain draft, route cancellation keeps it", async () => {
  setup(
    "/console/applications/club-api?ownerType=application&ownerId=club-api&application=club-api#links",
  );
  await screen.findByRole("tab", { name: "Resource mappings", selected: true });
  fireEvent.click(screen.getByLabelText("Link Database access"));
  fireEvent.change(screen.getByLabelText("ENV Database access"), {
    target: { value: "DATABASE_URL" },
  });
  const tab = screen.getByRole("tab", { name: /Resource mappings/ });
  fireEvent.keyDown(tab, { key: "End" });
  assert.equal(window.location.hash, "#instances");
  assert.ok(
    screen.getByRole("tab", { name: "Runtime instances", selected: true }),
  );
  fireEvent.click(screen.getByRole("tab", { name: /Resource mappings/ }));
  assert.equal(
    (screen.getByLabelText("ENV Database access") as HTMLInputElement).value,
    "DATABASE_URL",
  );
  fireEvent.click(
    within(
      screen.getByRole("navigation", { name: "Vault sections" }),
    ).getByRole("link", { name: "Secrets" }),
  );
  assert.ok(screen.getByRole("alertdialog", { name: "Unsaved changes" }));
  fireEvent.click(screen.getByRole("button", { name: "Stay" }));
  assert.equal(
    (screen.getByLabelText("ENV Database access") as HTMLInputElement).value,
    "DATABASE_URL",
  );
  assert.match(document.title, /Resource mappings.*Club API/);
});
test("Back and Forward restore page and tab URLs without fetching secret values", async () => {
  const { nav, calls } = setup("/console/applications");
  fireEvent.click(
    (await screen.findAllByRole("link", { name: "Edit application" }))[1]!,
  );
  await screen.findByRole("heading", { name: "Club API", level: 1 });
  fireEvent.click(screen.getByRole("tab", { name: "Resource mappings" }));
  await act(async () => {
    window.history.back();
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  await waitFor(() =>
    assert.ok(screen.getByRole("tab", { name: "Resources", selected: true })),
  );
  await act(async () => {
    window.history.back();
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  await waitFor(() =>
    assert.equal(window.location.pathname, "/console/applications"),
  );
  assert.equal(screen.queryByRole("tab"), null);
  await act(async () => {
    window.history.forward();
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  assert.ok(await screen.findByRole("heading", { name: "Club API", level: 1 }));
  assert.ok(calls.every((call) => !call.path.includes("/reveal/")));
});
test("failed resource creation retains fields and a dirty navigation guard", async () => {
  setup("/console/secrets/new", true);
  const field = await screen.findByLabelText("Resource purpose");
  fireEvent.change(field, { target: { value: "Synthetic test resource" } });
  fireEvent.change(screen.getByLabelText("Value"), {
    target: { value: "synthetic-value" },
  });
  fireEvent.submit(field.closest("form")!);
  await screen.findByRole("alert");
  assert.equal(
    (screen.getByLabelText("Value") as HTMLInputElement).value,
    "synthetic-value",
  );
  assert.equal(window.location.pathname, "/console/secrets/new");
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  assert.ok(screen.getByRole("alertdialog", { name: "Unsaved changes" }));
  fireEvent.click(screen.getByRole("button", { name: "Stay" }));
  assert.equal(
    (screen.getByLabelText("Resource purpose") as HTMLInputElement).value,
    "Synthetic test resource",
  );
});
test("appearance switches neutral themes and remembers only the appearance preference", async () => {
  setup("/console/architecture");
  const appearance = within(screen.getByRole("group", { name: "Appearance" }));
  fireEvent.click(appearance.getByRole("button", { name: "Dark" }));
  assert.equal(document.documentElement.dataset.theme, "dark");
  assert.equal(window.localStorage.getItem("vault-appearance"), "dark");
  fireEvent.click(appearance.getByRole("button", { name: "Light" }));
  assert.equal(document.documentElement.dataset.theme, "light");
  assert.equal(window.localStorage.length, 1);
  fireEvent.click(appearance.getByRole("button", { name: "System" }));
  assert.equal(document.documentElement.dataset.theme, "system");
});
test("architecture is a separate sidebar destination with settings links and honest root-service boundaries", async () => {
  const { calls } = setup("/console/architecture");
  assert.ok(screen.getByRole("heading", { name: "Architecture", level: 1 }));
  const graph = screen.getByRole("group", {
    name: "Kick Playr local architecture with settings links",
  });
  assert.ok(
    within(graph)
      .getByRole("link", { name: "Club API: open settings" })
      .getAttribute("href")
      ?.includes("/applications/club-api"),
  );
  assert.ok(
    within(graph)
      .getByRole("link", { name: "fcrww-kick-playr: open settings" })
      .getAttribute("href")
      ?.includes("/runtime/fcrww"),
  );
  fireEvent.click(screen.getByRole("tab", { name: "Bootstrap & boundaries" }));
  assert.equal(window.location.hash, "#bootstrap");
  assert.ok(
    screen.getByRole("heading", { name: "Root service configuration" }),
  );
  assert.ok(screen.getByText(/maintained by the deployment operator/));
  assert.equal(calls.length, 0);
  fireEvent.click(screen.getByRole("tab", { name: "System map" }));
  fireEvent.click(
    screen.getByRole("link", { name: "Club API: open settings" }),
  );
  assert.equal(window.location.pathname, "/console/applications/club-api");
  assert.equal(window.location.hash, "#links");
  await screen.findByRole("heading", { name: "Club API", level: 1 });
});

test("saving application details retains a different pending resource-mapping draft", async () => {
  const { calls } = setup("/console/applications/club-api#links");
  await screen.findByRole("tab", { name: "Resource mappings", selected: true });
  fireEvent.click(screen.getByLabelText("Link Database access"));
  fireEvent.change(screen.getByLabelText("ENV Database access"), {
    target: { value: "DATABASE_URL" },
  });
  fireEvent.click(screen.getByRole("tab", { name: "Details" }));
  fireEvent.change(screen.getByLabelText("Application name"), {
    target: { value: "Renamed Club API" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: "Save application details" }),
  );
  await screen.findByText("Changes saved.");
  await waitFor(() =>
    assert.equal(
      (screen.getByLabelText("Application name") as HTMLInputElement).value,
      "Renamed Club API",
    ),
  );
  fireEvent.click(screen.getByRole("tab", { name: /Resource mappings/ }));
  assert.equal(
    (screen.getByLabelText("ENV Database access") as HTMLInputElement).value,
    "DATABASE_URL",
  );
  assert.equal(calls.filter((call) => call.method !== "GET").length, 1);
  assert.deepEqual(calls.find((call) => call.method === "PUT")?.body, {
    id: "club-api",
    name: "Renamed Club API",
    description: "Club business API",
    revision: 0,
  });
  fireEvent.click(screen.getByRole("link", { name: "Back to applications" }));
  assert.ok(screen.getByRole("alertdialog", { name: "Unsaved changes" }));
});
test("canceling multi-entry browser Back recovers the original URL and pending mapping", async () => {
  setup("/console/applications");
  fireEvent.click(
    (await screen.findAllByRole("link", { name: "Edit application" }))[1]!,
  );
  await screen.findByRole("heading", { name: "Club API", level: 1 });
  fireEvent.click(screen.getByRole("tab", { name: "Resource mappings" }));
  fireEvent.click(screen.getByLabelText("Link Database access"));
  fireEvent.change(screen.getByLabelText("ENV Database access"), {
    target: { value: "DATABASE_URL" },
  });
  const accepted = window.location.href,
    originalConfirm = window.confirm;
  let prompts = 0;
  window.confirm = () => {
    prompts++;
    return false;
  };
  try {
    await act(async () => {
      window.history.go(-2);
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    await waitFor(() => assert.equal(window.location.href, accepted));
    assert.equal(prompts, 1);
    assert.equal(
      (screen.getByLabelText("ENV Database access") as HTMLInputElement).value,
      "DATABASE_URL",
    );
  } finally {
    window.confirm = originalConfirm;
  }
});
test("architecture server markup hydrates without recoverable errors", async () => {
  const { ArchitectureOverview } =
    await import("../src/components/architecture-overview");
  const { renderToString } = await import("react-dom/server");
  const { hydrateRoot } = await import("react-dom/client");
  const container = document.createElement("div");
  container.innerHTML = renderToString(<ArchitectureOverview />);
  document.body.append(container);
  const errors: unknown[] = [];
  let root: ReturnType<typeof hydrateRoot>;
  try {
    await act(async () => {
      root = hydrateRoot(container, <ArchitectureOverview />, {
        onRecoverableError: (error) => errors.push(error),
      });
    });
    assert.equal(errors.length, 0);
  } finally {
    await act(async () => root?.unmount());
    container.remove();
  }
});

test("startup redirects to Architecture and home navigation opens Architecture", async () => {
  const { default: Home } = await import("../src/app/page");
  assert.throws(
    () => Home(),
    (error: any) => error.digest?.includes("/console/architecture"),
  );
  setup("/console/applications");
  await screen.findByRole("link", { name: "New application" });
  const home = screen.getByRole("link", { name: "Kick Playr Key Vault home" });
  assert.equal(home.getAttribute("href"), "/console/architecture");
  fireEvent.click(home);
  assert.ok(screen.getByRole("heading", { name: "Architecture", level: 1 }));
  assert.equal(window.location.pathname, "/console/architecture");
});

test("same-page graph links select the requested tab and home restores the default map", async () => {
  setup("/console/architecture#map");
  fireEvent.click(
    screen.getByRole("link", { name: "Vault API: open settings" }),
  );
  assert.equal(window.location.hash, "#bootstrap");
  assert.ok(
    screen.getByRole("tab", { name: "Bootstrap & boundaries", selected: true }),
  );
  fireEvent.click(screen.getByRole("tab", { name: "Components & settings" }));
  fireEvent.click(
    screen.getByRole("link", { name: "Kick Playr Key Vault home" }),
  );
  assert.equal(window.location.pathname, "/console/architecture");
  assert.equal(window.location.hash, "");
  assert.ok(screen.getByRole("tab", { name: "System map", selected: true }));
});
test("streamed metadata cannot replace the visible record and tab title", async () => {
  setup("/console/applications/club-api#links");
  await screen.findByRole("tab", { name: "Resource mappings", selected: true });
  await act(async () => {
    document.title = "stale-id · Key Vault";
  });
  await waitFor(() =>
    assert.equal(document.title, "Resource mappings · Club API · Key Vault"),
  );
});
test("runtime instance actions show only the current application and respect rotation permission", async () => {
  const { calls } = setup("/console/applications/club-api#instances", false, [
    { _id: "club-process", applicationId: "club-api", retired: false },
    { _id: "other-process", applicationId: "vault-app", retired: false },
  ]);
  assert.ok(await screen.findByText("club-process"));
  assert.equal(screen.queryByText("other-process"), null);
  assert.equal(
    (
      screen.getByRole("button", {
        name: "Retire stopped instance",
      }) as HTMLButtonElement
    ).disabled,
    true,
  );
  assert.ok(screen.getByText(/requires rotation administration permission/));
  assert.ok(calls.every((call) => call.method === "GET"));
});
test("application keys explain operator provisioning and tenant keys start with a valid format", async () => {
  const mounted = setup("/console/keys/new");
  assert.ok(await screen.findByText("Application key provisioning"));
  assert.equal(screen.queryByRole("button", { name: "Create resource" }), null);
  mounted.unmount();
  const { calls } = setup(
    "/console/keys/new?ownerType=tenant&ownerId=fcrww&application=club-api",
  );
  const purpose = await screen.findByLabelText("Resource purpose");
  assert.equal(
    (
      screen.getByRole("combobox", {
        name: "Resource kind",
      }) as HTMLSelectElement
    ).value,
    "encryption-key",
  );
  assert.equal(
    (
      screen.getByRole("combobox", {
        name: "Value format",
      }) as HTMLSelectElement
    ).value,
    "hex64",
  );
  fireEvent.change(purpose, { target: { value: "Synthetic fixture key" } });
  fireEvent.change(screen.getByLabelText("Value"), {
    target: { value: "a".repeat(64) },
  });
  fireEvent.click(screen.getByRole("button", { name: "Create resource" }));
  await waitFor(() => assert.ok(calls.some((call) => call.method === "POST")));
  const saved = calls.find((call) => call.method === "POST")!;
  assert.equal(saved.body.kind, "encryption-key");
  assert.equal(saved.body.valueFormat, "hex64");
});
test("instance pagination and filtering keep the list compact without retiring anything", async () => {
  const { KeyRotationPanel } =
    await import("../src/components/key-rotation-panel");
  let retired = false;
  render(
    <KeyRotationPanel
      instances={Array.from({ length: 23 }, (_, index) => ({
        _id: `process-${index}`,
        applicationId: "club-api",
        retired: false,
      }))}
      onRetire={async () => {
        retired = true;
      }}
    />,
  );
  assert.equal(
    screen.getAllByRole("button", { name: "Retire stopped instance" }).length,
    10,
  );
  fireEvent.click(screen.getByRole("button", { name: "Next instances" }));
  assert.ok(screen.getByText("process-10"));
  assert.equal(screen.queryByText("process-0"), null);
  fireEvent.change(screen.getByLabelText("Search instances"), {
    target: { value: "process-22" },
  });
  assert.equal(
    screen.getAllByRole("button", { name: "Retire stopped instance" }).length,
    1,
  );
  assert.ok(screen.getByText("process-22"));
  assert.equal(retired, false);
});
test("integration fields remain editable before naming and submit schema value types correctly", async () => {
  const { IntegrationEditor } =
    await import("../src/components/integration-editor");
  const schema = {
    properties: {
      protocol: { type: "string", enum: ["smtp", "imap"] },
      tls: { type: "boolean" },
      port: { type: "integer" },
    },
    required: ["protocol", "tls"],
  };
  let saved: Record<string, unknown> | undefined;
  const mounted = render(
    <IntegrationEditor
      schema={schema}
      canSubmit={false}
      submitHint="Enter an integration name before saving."
      onSave={async (value) => {
        saved = value;
      }}
    />,
  );
  const protocol = screen.getByRole("combobox", {
    name: /Protocol/,
  }) as HTMLSelectElement;
  assert.equal(protocol.disabled, false);
  assert.equal(
    (
      screen.getByRole("button", {
        name: "Save integration",
      }) as HTMLButtonElement
    ).disabled,
    true,
  );
  fireEvent.change(protocol, { target: { value: "smtp" } });
  fireEvent.change(screen.getByRole("combobox", { name: /TLS/ }), {
    target: { value: "false" },
  });
  fireEvent.change(screen.getByLabelText("Port"), { target: { value: "0" } });
  fireEvent.change(screen.getByLabelText("Port"), { target: { value: "" } });
  mounted.rerender(
    <IntegrationEditor
      schema={schema}
      onSave={async (value) => {
        saved = value;
      }}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Save integration" }));
  await waitFor(() => assert.ok(saved));
  assert.ok(saved);
  assert.equal(saved.protocol, "smtp");
  assert.equal(saved.tls, false);
  assert.equal(saved.port, undefined);
});
