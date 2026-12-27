import Link from "next/link";
import { LandingTopbar } from "@/components/layout/LandingTopbar";
import { BrandMark } from "@/components/layout/BrandMark";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <LandingTopbar />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-border bg-surface-subtle/40 pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center gap-4 px-5 py-8 text-center text-xs text-muted-foreground sm:flex-row sm:justify-between sm:px-6 sm:text-left lg:px-10 2xl:max-w-[1680px]">
          <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-3">
            <BrandMark />
            <span className="hidden text-border-strong sm:inline">·</span>
            <span className="text-muted-foreground">
              Do limite ao campo vetorial
            </span>
          </div>

          <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-5">
            <nav
              aria-label="Links do rodapé"
              className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2"
            >
              <Link
                href="/calculator"
                className="transition-colors hover:text-foreground"
              >
                Calculadora
              </Link>
              <Link
                href="/grapher"
                className="transition-colors hover:text-foreground"
              >
                Estúdio 2D/3D
              </Link>
              <Link
                href="/lab"
                className="transition-colors hover:text-foreground"
              >
                Laboratórios
              </Link>
            </nav>
            <span className="hidden h-3 w-px bg-border sm:inline-block" />
            <p className="text-center text-muted-foreground/90">
              © 2026 DelHess
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
