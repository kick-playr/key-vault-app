import React from "react";
import { redirect } from "next/navigation";
import Home from "../../../components/vault-home";
export const dynamic = "force-dynamic";
export default async function ConsolePage({
  params,
  searchParams,
}: {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ path = [] }, search] = await Promise.all([params, searchParams]);
  if (!path.length) redirect("/console/architecture");
  const query = new URLSearchParams();
  for (const key of ["ownerType", "ownerId", "application", "version"]) {
    const value = search[key];
    if (typeof value === "string") query.set(key, value);
  }
  return (
    <Home
      initialPath={
        "/console/" +
        path.map(encodeURIComponent).join("/") +
        (query.size ? "?" + query : "")
      }
    />
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const { path = [] } = await params;
  const sections: Record<string, string> = {
    architecture: "Architecture",
    runtime: "Runtime configuration",
    applications: "Applications",
    keys: "Keys",
    secrets: "Secrets",
  };
  const task =
    path[1] === "new"
      ? path[0] === "applications"
        ? "Create application"
        : path[2] === "integration"
          ? "Create integration"
          : path[0] === "keys"
            ? "Create encryption key"
            : "Create resource"
      : undefined;
  return {
    title: `${task ?? path[1] ?? sections[path[0] ?? "architecture"] ?? "Key Vault"} · Key Vault`,
  };
}
