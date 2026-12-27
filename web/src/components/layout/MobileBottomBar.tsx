"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import {
  MOBILE_PRIMARY_ITEMS,
  NAV_GROUP_LABELS,
  NAV_ITEMS,
  type NavGroup,
} from "@/lib/navigation";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { cn } from "@/lib/utils";

const GROUP_ORDER: NavGroup[] = ["core", "study", "reference"];

function isRouteActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Barra inferior compacta para mobile/tablets menores (< lg).
 * Respeita safe areas e garante alvos de toque >= 44×44 px.
 */
export function MobileBottomBar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const secondaryActive = NAV_ITEMS.some(
    (item) => !item.mobilePrimary && isRouteActive(pathname, item.href),
  );

  return (
    <nav
      aria-label="Navegação mobile"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--dock-border)] bg-[var(--dock-surface)] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 items-center gap-1">
        {MOBILE_PRIMARY_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isRouteActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1 text-[10px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                active
                  ? "bg-accent-tint text-accent-soft"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-10 items-center justify-center rounded-full transition-colors",
                  active && "bg-primary text-primary-foreground",
                )}
              >
                <Icon className="size-4" />
              </span>
              <span className="max-w-full truncate">{item.shortLabel}</span>
            </Link>
          );
        })}

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label="Abrir todos os módulos"
              className={cn(
                "flex min-h-12 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1 text-[10px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                secondaryActive
                  ? "bg-accent-tint text-accent-soft"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-10 items-center justify-center rounded-full",
                  secondaryActive && "bg-primary text-primary-foreground",
                )}
              >
                <Menu className="size-4" />
              </span>
              <span>Mais</span>
            </button>
          </SheetTrigger>
          <SheetContent side="bottom">
            <SheetHeader>
              <SheetTitle>Módulos do DelHess</SheetTitle>
              <SheetDescription>
                Acesso rápido a todas as áreas do MVP e preferências.
              </SheetDescription>
            </SheetHeader>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 pb-4">
              {GROUP_ORDER.map((group) => {
                const items = NAV_ITEMS.filter((i) => i.group === group);
                return (
                  <div key={group} className="space-y-2">
                    <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                      {NAV_GROUP_LABELS[group]}
                    </p>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {items.map((item) => {
                        const Icon = item.icon;
                        const active = isRouteActive(pathname, item.href);
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setOpen(false)}
                            className={cn(
                              "flex min-h-12 items-center gap-3 rounded-2xl border px-3.5 py-2.5 transition-colors",
                              active
                                ? "border-primary/40 bg-accent-tint text-foreground"
                                : "border-border bg-surface-subtle/60 text-foreground hover:border-border-strong",
                            )}
                          >
                            <span
                              className={cn(
                                "inline-flex size-9 shrink-0 items-center justify-center rounded-full",
                                active
                                  ? "bg-primary text-primary-foreground"
                                  : "bg-surface text-accent-soft",
                              )}
                            >
                              <Icon className="size-4" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium">
                                {item.label}
                              </span>
                            </span>
                            <Badge
                              variant={item.status === "preview" ? "default" : "neutral"}
                              className="text-[10px]"
                            >
                              {item.status === "preview" ? "Preview" : item.phase}
                            </Badge>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              <div className="border-t border-border pt-3">
                <ThemeToggle showLabel />
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
}
