"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { parseConsoleRoute } from "../lib/console-route";

// Preserve Next's history payload. URLs contain only routing metadata.
export function useConsoleNavigation(initialPath = "/console/runtime") {
  const [path, setPath] = useState(initialPath);
  const [pending, setPending] = useState<string>();
  const dirty = useRef(false);
  const accepted = useRef(initialPath);
  const index = useRef(0);
  const recovering = useRef(false);
  const [draftRevision, setDraftRevision] = useState(0);
  const markDirty = useCallback((value: boolean) => {
    if (dirty.current !== value) {
      dirty.current = value;
      setDraftRevision((n) => n + 1);
    }
  }, []);
  useEffect(() => {
    const current = () =>
      window.location.pathname + window.location.search + window.location.hash;
    accepted.current = current();
    setPath(current());
    index.current = window.history.state?.vaultIndex ?? 0;
    window.history.replaceState(
      { ...window.history.state, vaultIndex: index.current },
      "",
      current(),
    );
    const pop = () => {
      const next = current(),
        nextIndex = window.history.state?.vaultIndex;
      if (recovering.current) {
        recovering.current = false;
        return;
      }
      const samePage = next.split("#")[0] === accepted.current.split("#")[0];
      if (
        !samePage &&
        dirty.current &&
        !window.confirm("Discard unsaved changes and leave this page?")
      ) {
        if (typeof nextIndex === "number" && nextIndex !== index.current) {
          recovering.current = true;
          window.history.go(index.current - nextIndex);
        } else
          window.history.pushState(
            { ...window.history.state, vaultIndex: index.current },
            "",
            accepted.current,
          );
        return;
      }
      if (!samePage) dirty.current = false;
      index.current = nextIndex ?? index.current;
      accepted.current = next;
      setPath(next);
    };
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("popstate", pop);
    window.addEventListener("hashchange", pop);
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("popstate", pop);
      window.removeEventListener("hashchange", pop);
      window.removeEventListener("beforeunload", warn);
    };
  }, []);
  function commit(href: string) {
    const target = new URL(href, window.location.href);
    const samePage =
      target.pathname + target.search ===
      window.location.pathname + window.location.search;
    if (!samePage) dirty.current = false;
    index.current++;
    window.history.pushState(
      { ...window.history.state, vaultIndex: index.current },
      "",
      href,
    );
    accepted.current = href;
    setPath(href);
    setDraftRevision((n) => n + 1);
    window.dispatchEvent(new window.Event("hashchange"));
    return true;
  }
  function navigate(href: string) {
    const target = new URL(href, window.location.href);
    const samePage =
      target.pathname + target.search ===
      window.location.pathname + window.location.search;
    if (dirty.current && !samePage) {
      setPending(href);
      return false;
    }
    return commit(href);
  }
  return {
    pending,
    stay: () => setPending(undefined),
    discard: () => {
      if (pending) {
        commit(pending);
        setPending(undefined);
      }
    },
    route: parseConsoleRoute(path),
    path,
    navigate,
    markDirty,
    dirty: dirty.current,
    draftRevision,
  };
}
