export const consoleSections = [
  "runtime",
  "applications",
  "keys",
  "secrets",
  "architecture",
] as const;
export type ConsoleSection = (typeof consoleSections)[number];
export type ConsoleRoute = {
  section: ConsoleSection;
  record?: string;
  task?: string;
  ownerType: string;
  ownerId: string;
  application: string;
  version?: string;
};
export function parseConsoleRoute(path: string): ConsoleRoute {
  const url = new URL(path, "http://localhost");
  const parts = url.pathname.split("/").filter(Boolean);
  const offset = parts[0] === "console" ? 1 : 0;
  const section = consoleSections.includes(parts[offset] as ConsoleSection)
    ? (parts[offset] as ConsoleSection)
    : "runtime";
  const record = parts[offset + 1];
  const ownerType =
    section === "runtime" && record
      ? "tenant"
      : section === "applications" && record && record !== "new"
        ? "application"
        : url.searchParams.get("ownerType") === "tenant"
          ? "tenant"
          : "application";
  const ownerId =
    record && record !== "new" && ["runtime", "applications"].includes(section)
      ? decodeURIComponent(record)
      : url.searchParams.get("ownerId") || "vault-app";
  return {
    section,
    record: record ? decodeURIComponent(record) : undefined,
    task: parts[offset + 2],
    version: url.searchParams.get("version") ?? undefined,
    ownerType,
    ownerId,
    application:
      ownerType === "application"
        ? ownerId
        : url.searchParams.get("application") || "club-api",
  };
}
export function consoleHref(
  route: ConsoleRoute,
  patch: Partial<ConsoleRoute> = {},
  tab?: string,
): string {
  const next = { ...route, ...patch };
  const query = new URLSearchParams({
    ownerType: next.ownerType,
    ownerId: next.ownerId,
    application: next.application,
  });
  if (next.version) query.set("version", next.version);
  return (
    "/console/" +
    next.section +
    (next.record ? "/" + encodeURIComponent(next.record) : "") +
    (next.task ? "/" + next.task : "") +
    "?" +
    query +
    (tab ? "#" + tab : "")
  );
}
