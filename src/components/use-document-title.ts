"use client";
import { useEffect } from "react";

// Next's streamed metadata can arrive after the client editor has loaded its
// record name. Keep the visible workspace's title authoritative until it leaves.
export function useDocumentTitle(title?: string) {
  useEffect(() => {
    if (!title) return;
    const apply = () => {
      if (document.title !== title) document.title = title;
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => observer.disconnect();
  }, [title]);
}
