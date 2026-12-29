"use client";

import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Search, Sparkles, X } from "lucide-react";
import { SEARCH_MODULES, SEARCH_SUGGESTIONS, isSearchQuery, searchCatalog } from "@/lib/search";
import type { SearchAvailability, SearchResult } from "@/lib/search";
import { cn } from "@/lib/utils";

const availabilityLabel: Record<SearchAvailability, string> = {
  available: "Disponível",
  preview: "Preview",
  planned: "Planejado",
};

function getGroups(results: SearchResult[]) {
  return SEARCH_MODULES.map((module) => ({
    ...module,
    results: results.filter((result) => result.moduleId === module.id),
  })).filter((module) => module.results.length > 0);
}

export function SearchPanel({
  onNavigate,
  autoFocus = false,
  inputId = "delhess-search",
  compact = false,
}: {
  onNavigate?: () => void;
  autoFocus?: boolean;
  inputId?: string;
  compact?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const results = useMemo(() => searchCatalog(query), [query]);
  const groups = useMemo(() => getGroups(results), [results]);
  const hasQuery = isSearchQuery(query);

  const chooseResult = (result: SearchResult) => {
    setQuery(result.title);
    onNavigate?.();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!results.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => (current + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => (current - 1 + results.length) % results.length);
    } else if (event.key === "Enter" && hasQuery) {
      event.preventDefault();
      const selected = results[activeIndex] ?? results[0];
      chooseResult(selected);
      router.push(selected.href);
    }
  };

  const contentId = `${inputId}-results`;

  return (
    <div className={cn("relative w-full min-w-0 max-w-full", compact ? "sm:max-w-3xl" : "sm:max-w-4xl")}>
      <label
        htmlFor={inputId}
        className="flex min-h-14 items-center gap-3 rounded-2xl border border-border bg-surface/95 px-4 transition-colors focus-within:border-accent-soft/65 focus-within:ring-2 focus-within:ring-accent-tint sm:min-h-16 sm:rounded-3xl sm:px-5"
      >
        <Search aria-hidden="true" className="size-5 shrink-0 text-accent-soft" />
        <input
          ref={inputRef}
          id={inputId}
          autoFocus={autoFocus}
          type="text"
          value={query}
          aria-label="Pesquisar conceitos e ferramentas matemáticas"
          onChange={(event) => { setQuery(event.target.value); setActiveIndex(0); }}
          onKeyDown={handleKeyDown}
          placeholder="O que você deseja estudar hoje?"
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded
          aria-controls={contentId}
          aria-activedescendant={hasQuery && results.length ? `${inputId}-option-${results[activeIndex]?.id}` : undefined}
          className="delhess-search-input h-10 min-w-0 flex-1 border-0 bg-transparent py-2 text-sm leading-normal text-foreground outline-none ring-0 placeholder:text-muted-foreground focus:border-0 focus:outline-none focus:ring-0 sm:text-base"
        />
        {query && (
          <button
            type="button"
            onClick={() => { setQuery(""); setActiveIndex(0); inputRef.current?.focus(); }}
            aria-label="Limpar pesquisa"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent-tint hover:text-foreground focus-visible:outline-none"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        )}
      </label>

      <div className="mt-2 overflow-hidden rounded-2xl border border-border bg-surface/98 p-2 shadow-sm backdrop-blur-md">
        <div
          id={contentId}
          role={hasQuery && results.length > 0 ? "listbox" : undefined}
          aria-label="Resultados da pesquisa DelHess"
          className="delhess-search-results max-h-[min(48dvh,27rem)] overflow-y-auto overscroll-contain"
        >
        {!hasQuery ? (
          <div className="p-2">
            <p className="mb-2 flex items-center gap-2 px-2 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              <Sparkles className="size-3.5 text-accent-soft" /> Sugestões de pesquisa
            </p>
            <div className="flex flex-wrap gap-2">
              {SEARCH_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => { setQuery(suggestion); setActiveIndex(0); inputRef.current?.focus(); }}
                  className="rounded-full border border-border bg-surface-subtle px-3 py-2 text-xs text-foreground transition-colors hover:border-accent-soft/45 hover:bg-accent-tint focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : results.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            Nenhum resultado para <span className="font-medium text-foreground">“{query.trim()}”</span>.
            <span className="mt-1 block text-xs">Tente um conceito, símbolo ou outro termo.</span>
          </p>
        ) : (
          <div className="space-y-1">
            {groups.map((group) => (
              <section key={group.id} aria-label={group.label}>
                <h3 className="px-3 pb-1 pt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                  {group.label}
                </h3>
                <div>
                  {group.results.map((result) => {
                    const index = results.findIndex((item) => item.id === result.id);
                    const Icon = result.icon;
                    return (
                      <Link
                        id={`${inputId}-option-${result.id}`}
                        key={result.id}
                        href={result.href}
                        role="option"
                        aria-selected={activeIndex === index}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => chooseResult(result)}
                        className={cn(
                          "group flex min-w-0 items-center gap-3 rounded-xl px-3 py-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                          activeIndex === index ? "bg-accent-tint" : "hover:bg-surface-subtle",
                        )}
                      >
                        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-accent-soft">
                          <Icon aria-hidden="true" className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="text-sm font-medium text-foreground">{result.title}</span>
                            <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[9px] uppercase tracking-wide text-muted-foreground">
                              {availabilityLabel[result.availability]}
                            </span>
                          </span>
                          <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{result.description}</span>
                        </span>
                        <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground opacity-60 transition-opacity group-hover:opacity-100" />
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
