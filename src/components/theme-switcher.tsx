"use client";
import React, { useEffect, useState } from "react";
import {
  SunIcon,
  MoonIcon,
  ComputerDesktopIcon,
} from "@heroicons/react/24/outline";
type Theme = "light" | "dark" | "system";
export function ThemeSwitcher() {
  const [theme, setTheme] = useState<Theme>("system");
  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem("vault-appearance");
    } catch {
      /* Storage may be disabled. */
    }
    const next = stored === "light" || stored === "dark" ? stored : "system";
    setTheme(next);
    document.documentElement.dataset.theme = next;
  }, []);
  return (
    <div className="theme-switcher" role="group" aria-label="Appearance">
      {(
        [
          ["light", "Light", SunIcon],
          ["dark", "Dark", MoonIcon],
          ["system", "System", ComputerDesktopIcon],
        ] as const
      ).map(([value, label, Icon]) => (
        <button
          key={value}
          type="button"
          aria-pressed={theme === value}
          title={label + " appearance"}
          onClick={() => {
            setTheme(value);
            document.documentElement.dataset.theme = value;
            try {
              window.localStorage.setItem("vault-appearance", value);
            } catch {
              /* Appearance still applies in memory. */
            }
          }}
        >
          <Icon aria-hidden="true" />
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}
