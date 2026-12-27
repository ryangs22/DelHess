"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export function ThemeToggle({ className, showLabel = false }: ThemeToggleProps) {
  const { theme, mounted, toggleTheme } = useTheme();
  const isDark = mounted ? theme === "dark" : true;
  const label = isDark ? "Ativar tema claro" : "Ativar tema escuro";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2.5 rounded-full border border-border bg-surface-subtle text-muted-foreground transition-colors duration-150 hover:border-accent-soft/40 hover:bg-accent-tint hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        showLabel && "w-full justify-start px-3.5 text-sm font-medium",
        className,
      )}
    >
      {isDark ? (
        <Sun className="size-4 shrink-0 text-accent-warm" />
      ) : (
        <Moon className="size-4 shrink-0 text-primary" />
      )}
      {showLabel && (
        <span className="truncate">
          {isDark ? "Tema claro" : "Tema escuro"}
        </span>
      )}
    </button>
  );
}
