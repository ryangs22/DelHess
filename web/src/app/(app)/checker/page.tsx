import type { Metadata } from "next";
import { PlannedModuleCard } from "@/components/layout/PlannedModuleCard";
import { findNavItem } from "@/lib/navigation";

export const metadata: Metadata = { title: "Corretor de Passos" };

export default function CheckerPage() {
  const item = findNavItem("/checker")!;
  return (
    <PlannedModuleCard
      item={item}
      highlights={[
        "Entrada multi-linha via MathLive verificada pelo step_checker no SymPy.",
        "Destaque da primeira passagem incorreta com dica antes de revelar a solução.",
        "Integração direta com o Caderno de Erros (SM-2) para usuários logados.",
      ]}
    />
  );
}
