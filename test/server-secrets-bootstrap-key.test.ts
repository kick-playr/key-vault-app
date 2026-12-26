import test from "node:test";
import assert from "node:assert/strict";
import * as secrets from "../src/lib/server-secrets-core";

type Fingerprint = (environment: Record<string, string | undefined>) => string;
const fingerprint = () => {
  const value = Reflect.get(secrets, "consoleSecretsBootstrapKey");
  assert.equal(
    typeof value,
    "function",
    "bootstrap identity must be derived from its configuration inputs",
  );
  return value as Fingerprint;
};
const managed = {
  NODE_ENV: "development",
  VAULT_URL: "http://127.0.0.1:4000",
  VAULT_APPLICATION_ID: "vault-app",
  VAULT_ENVIRONMENT: "development",
  VAULT_GRANT: "test-grant",
};

test("Vault-published Clerk values do not replace and close the active bootstrap source", () => {
  const key = fingerprint();
  assert.equal(
    key(managed),
    key({
      ...managed,
      CLERK_SECRET_KEY: "sk_test_published",
      CLERK_ENCRYPTION_KEY: "published-encryption",
      CLERK_PUBLISHABLE_KEY: "pk_test_public",
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_public",
      SECRETS_KEYS_STRATEGY: "LOCAL_KEYVAULT",
    }),
  );
});

test("actual managed bootstrap configuration changes still replace the source", () => {
  const key = fingerprint();
  for (const [name, value] of Object.entries({
    VAULT_URL: "http://localhost:4000",
    VAULT_APPLICATION_ID: "different-app",
    VAULT_ENVIRONMENT: "test",
    VAULT_GRANT: "replacement-grant",
    NODE_ENV: "test",
  })) {
    assert.notEqual(key(managed), key({ ...managed, [name]: value }));
  }
  assert.ok(!key(managed).includes(managed.VAULT_GRANT));
});

test("environment-owned Clerk credentials remain part of legacy source identity", () => {
  const key = fingerprint();
  const environment = {
    NODE_ENV: "development",
    CLERK_SECRET_KEY: "sk_test_before",
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_before",
  };
  assert.notEqual(
    key(environment),
    key({ ...environment, CLERK_SECRET_KEY: "sk_test_after" }),
  );
  assert.notEqual(
    key(environment),
    key({ ...environment, NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_after" }),
  );
});
