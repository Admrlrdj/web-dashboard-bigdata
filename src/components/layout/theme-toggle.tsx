"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const [isLight, setIsLight] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    setIsLight(document.documentElement.classList.contains("light"));
  }, []);

  const toggleTheme = React.useCallback(() => {
    const root = document.documentElement;
    // Suppress CSS transitions during theme switch to prevent color smearing (better-ui)
    root.classList.add("theme-switching");
    const nextLight = !root.classList.contains("light");
    root.classList.toggle("light", nextLight);
    try {
      window.localStorage.setItem("k6-theme-v2", nextLight ? "light" : "dark");
    } catch {
      // Ignore storage errors in restricted environments
    }
    setIsLight(nextLight);
    void window.getComputedStyle(root).backgroundColor;
    window.requestAnimationFrame(() => {
      root.classList.remove("theme-switching");
    });
  }, []);

  const label = mounted
    ? isLight
      ? "Ganti ke mode gelap"
      : "Ganti ke mode terang"
    : "Ganti tema warna";

  return (
    <Button
      variant="subtle"
      size="icon"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="h-8 w-8 shrink-0"
    >
      {mounted && isLight ? (
        <Moon className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
      ) : (
        <Sun className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
      )}
    </Button>
  );
}
