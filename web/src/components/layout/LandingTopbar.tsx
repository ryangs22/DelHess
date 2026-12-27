import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandMark } from "@/components/layout/BrandMark";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Button } from "@/components/ui/button";

export function LandingTopbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-10 2xl:max-w-[1680px]">
        <BrandMark />

        <nav
          aria-label="Seções da página inicial"
          className="hidden items-center gap-6 text-sm text-muted-foreground md:flex"
        >
          <a
            href="#principio"
            className="transition-colors hover:text-foreground"
          >
            Princípio
          </a>
          <a
            href="#ferramentas"
            className="transition-colors hover:text-foreground"
          >
            Ferramentas
          </a>
          <a
            href="#visualizacao"
            className="transition-colors hover:text-foreground"
          >
            Visualização 3D
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button asChild size="sm" className="min-h-10 rounded-full px-4">
            <Link href="/calculator">
              <span>Abrir preview</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
