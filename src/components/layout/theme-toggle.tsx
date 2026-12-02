"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const [dark, setDark] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggleTheme = React.useCallback(() => {
    const root = document.documentElement;
    // Suppress CSS transitions during theme switch to prevent color smearing (better-ui)
    root.classList.add("theme-switching");
    const nextDark = !root.classList.contains("dark");
    root.classList.toggle("dark", nextDark);
    try {
      window.localStorage.setItem("k6-theme", nextDark ? "dark" : "light");
    } catch {
      // Ignore storage failures in restricted contexts
    }
    setDark(nextDark);
    // Force style flush then restore transitions on next frame
    void window.getComputedStyle(root).backgroundColor;
    window.requestAnimationFrame(() => {
      root.classList.remove("theme-switching");
    });
  }, []);

  const label = mounted
    ? dark
      ? "Ganti ke mode terang"
      : "Ganti ke mode gelap"
    : "Ganti tema warna";

  return (
    <Button
      variant="subtle"
      size="icon"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="h-9 w-9 sm:h-9 sm:w-9 shrink-0"
    >
      {mounted && dark ? (
        <Sun className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      )}
    </Button>
  );
}
