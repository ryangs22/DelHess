import type { Metadata } from "next";
import { PlannedModuleCard } from "@/components/layout/PlannedModuleCard";
import { findNavItem } from "@/lib/navigation";

export const metadata: Metadata = { title: "Pegadinhas" };

export default function CounterexamplesPage() {
  const item = findNavItem("/counterexamples")!;
  return (
    <PlannedModuleCard
      item={item}
      highlights={[
        "Conteúdo estático em web/content/counterexamples.ts (stub preservado até a Fase 8).",
        "Exemplos clássicos: |x|, parciais sem continuidade, série harmônica e limite dependente de caminho.",
        "Visualização interativa reaproveitando o Estúdio 2D/3D.",
      ]}
    />
  );
}
