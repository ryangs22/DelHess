"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Moon,
  Search,
  Sun,
  UserRound,
} from "lucide-react";
import {
  NAV_ITEMS,
  type NavGroup,
  type NavItem,
} from "@/lib/navigation";
import { useTheme } from "@/components/providers/ThemeProvider";
import { NablaIcon } from "@/components/icons/NablaIcon";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const GROUP_ORDER: NavGroup[] = ["core", "study", "reference"];

interface SidebarDockProps {
  expanded: boolean;
  onToggleExpanded: () => void;
  onOpenSearch: () => void;
}

function isRouteActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function DockLink({
  item,
  active,
  expanded,
}: {
  item: NavItem;
  active: boolean;
  expanded: boolean;
}) {
  const Icon = item.icon;

  const link = (
    <Link
      href={item.href}
      aria-label={item.label}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex min-h-11 shrink-0 items-center rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        expanded ? "w-full gap-3 px-3" : "size-11 justify-center",
        active
          ? "bg-primary text-primary-foreground shadow-sm"
          : "text-muted-foreground hover:bg-accent-tint hover:text-foreground",
      )}
    >
      <Icon
        className={cn(
          "size-[1.15rem] shrink-0 transition-transform duration-150",
          !active && "group-hover:scale-105",
        )}
      />
      {expanded && (
        <span className="min-w-0 flex-1 truncate text-sm font-medium">
          {item.shortLabel}
        </span>
      )}
      {expanded && item.status === "preview" && (
        <span
          className={cn(
            "size-1.5 shrink-0 rounded-full",
            active ? "bg-primary-foreground/85" : "bg-accent-soft",
          )}
          aria-hidden="true"
        />
      )}
    </Link>
  );

  if (expanded) return link;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right" className="flex items-center gap-2">
        <span>{item.label}</span>
        {item.status === "planned" && (
          <span className="font-mono text-[10px] text-muted-foreground">
            {item.phase}
          </span>
        )}
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * Navegação lateral em formato de pílula (dock vertical) para telas largas (>= lg).
 * Topo e rodapé permanecem fixos; apenas os módulos rolam internamente sem scrollbar visual.
 * Os tooltips são renderizados via Portal Radix, portanto não são cortados pela cápsula.
 */
export function SidebarDock({ expanded, onToggleExpanded, onOpenSearch }: SidebarDockProps) {
  const pathname = usePathname();
  const { theme, mounted, toggleTheme } = useTheme();
  const isDark = mounted ? theme === "dark" : true;

  return (
    <TooltipProvider delayDuration={180}>
      <aside
        aria-label="Navegação principal"
        className={cn(
          "fixed top-1/2 left-4 z-40 hidden -translate-y-1/2 lg:flex",
          "max-h-[calc(100dvh-2rem)] flex-col overflow-hidden",
          "border border-[var(--dock-border)] bg-[var(--dock-surface)] py-2.5 shadow-[var(--dock-shadow)] backdrop-blur-md",
          "transition-[width,border-radius,padding] duration-200 ease-out",
          expanded
            ? "w-[15rem] rounded-[2rem] px-3"
            : "w-[4.25rem] items-center rounded-[2.25rem] px-2",
        )}
      >
        {/* Topo fixo: marca */}
        <div
          className={cn(
            "flex shrink-0 flex-col",
            expanded ? "w-full" : "items-center",
          )}
        >
          <Link
            href="/"
            aria-label="DelHess — Ir para a página inicial"
            className={cn(
              "flex min-h-11 shrink-0 items-center rounded-full transition-colors hover:bg-accent-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              expanded ? "w-full gap-2.5 px-2.5" : "size-11 justify-center",
            )}
          >
            <span
              aria-hidden="true"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-accent-soft/40 bg-accent-tint text-accent-soft"
            >
              <NablaIcon className="size-[1.05rem]" />
            </span>
            {expanded && (
              <span className="truncate text-sm font-semibold tracking-tight text-foreground">
                Del<span className="text-accent-soft">Hess</span>
              </span>
            )}
          </Link>
          <div
            role="separator"
            className={cn(
              "my-1.5 h-px shrink-0 bg-border/80",
              expanded ? "mx-2" : "w-7",
            )}
          />
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Abrir pesquisa global"
            className={cn(
              "flex min-h-11 shrink-0 items-center rounded-full text-muted-foreground transition-colors hover:bg-accent-tint hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              expanded ? "w-full gap-3 px-3" : "size-11 justify-center",
            )}
          >
            <Search aria-hidden="true" className="size-[1.15rem] shrink-0" />
            {expanded && <span className="flex-1 text-left text-sm font-medium">Pesquisar</span>}
            {expanded && <kbd className="font-mono text-[10px] text-muted-foreground">⌘K</kbd>}
          </button>
        </div>

        {/* Região central rolável (scrollbar oculta visualmente, scroll preservado) */}
        <nav
          aria-label="Módulos"
          className={cn(
            "delhess-no-scrollbar flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden py-1",
            expanded ? "w-full" : "w-full items-center",
          )}
        >
          {GROUP_ORDER.map((group, groupIndex) => {
            const items = NAV_ITEMS.filter((item) => item.group === group);
            return (
              <div
                key={group}
                className={cn(
                  "flex flex-col gap-1",
                  expanded ? "w-full" : "items-center",
                )}
              >
                {groupIndex > 0 && (
                  <div
                    role="separator"
                    className={cn(
                      "my-1.5 h-px shrink-0 bg-border/80",
                      expanded ? "mx-2" : "w-7",
                    )}
                  />
                )}
                {items.map((item) => (
                  <DockLink
                    key={item.href}
                    item={item}
                    active={isRouteActive(pathname, item.href)}
                    expanded={expanded}
                  />
                ))}
              </div>
            );
          })}
        </nav>

        {/* Rodapé fixo: tema, conta (Fase 5) e expansão */}
        <div
          className={cn(
            "flex shrink-0 flex-col gap-1 pt-1",
            expanded ? "w-full" : "items-center",
          )}
        >
          <div
            role="separator"
            className={cn(
              "my-1 h-px shrink-0 bg-border/80",
              expanded ? "mx-2" : "w-7",
            )}
          />

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? "Ativar tema claro" : "Ativar tema escuro"}
                className={cn(
                  "flex min-h-11 shrink-0 cursor-pointer items-center rounded-full text-muted-foreground transition-colors hover:bg-accent-tint hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  expanded
                    ? "w-full gap-3 px-3 text-sm font-medium"
                    : "size-11 justify-center",
                )}
              >
                {isDark ? (
                  <Sun className="size-[1.1rem] shrink-0 text-accent-warm" />
                ) : (
                  <Moon className="size-[1.1rem] shrink-0 text-primary" />
                )}
                {expanded && (
                  <span className="truncate">
                    {isDark ? "Tema claro" : "Tema escuro"}
                  </span>
                )}
              </button>
            </TooltipTrigger>
            {!expanded && (
              <TooltipContent side="right">
                {isDark ? "Ativar tema claro" : "Ativar tema escuro"}
              </TooltipContent>
            )}
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <span
                role="status"
                aria-label="Conta — disponível na Fase 5"
                className={cn(
                  "flex min-h-11 shrink-0 items-center rounded-full text-muted-foreground/60",
                  expanded
                    ? "w-full gap-3 px-3 text-sm"
                    : "size-11 justify-center",
                )}
              >
                <UserRound className="size-[1.1rem] shrink-0" />
                {expanded && (
                  <span className="truncate text-xs">Conta (Fase 5)</span>
                )}
              </span>
            </TooltipTrigger>
            {!expanded && (
              <TooltipContent side="right">
                Conta e sincronização (Fase 5)
              </TooltipContent>
            )}
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onToggleExpanded}
                aria-label={expanded ? "Recolher navegação" : "Expandir navegação"}
                aria-expanded={expanded}
                className={cn(
                  "flex min-h-10 shrink-0 cursor-pointer items-center rounded-full border border-border/80 bg-surface-subtle/70 text-muted-foreground transition-colors hover:border-accent-soft/40 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  expanded
                    ? "w-full justify-between px-3 text-xs font-medium"
                    : "size-10 justify-center",
                )}
              >
                {expanded && <span>Recolher</span>}
                {expanded ? (
                  <ChevronLeft className="size-4 shrink-0" />
                ) : (
                  <ChevronRight className="size-4 shrink-0" />
                )}
              </button>
            </TooltipTrigger>
            {!expanded && (
              <TooltipContent side="right">Expandir navegação</TooltipContent>
            )}
          </Tooltip>
        </div>
      </aside>
    </TooltipProvider>
  );
}
