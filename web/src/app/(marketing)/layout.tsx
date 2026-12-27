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
      <footer className="border-t border-border bg-surface-subtle/40">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6 lg:px-10 2xl:max-w-[1680px]">
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
            <BrandMark />
            <span className="hidden text-border-strong sm:inline">·</span>
            <span>Do limite ao campo vetorial</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/calculator"
              className="transition-colors hover:text-foreground"
            >
              Calculadora (preview)
            </Link>
            <Link
              href="/grapher"
              className="transition-colors hover:text-foreground"
            >
              Estúdio 2D/3D
            </Link>
            <span>© 2026 DelHess</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
