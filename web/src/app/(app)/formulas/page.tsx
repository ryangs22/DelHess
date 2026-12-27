import type { Metadata } from "next";
import { PlannedModuleCard } from "@/components/layout/PlannedModuleCard";
import { findNavItem } from "@/lib/navigation";

export const metadata: Metadata = { title: "Formulário" };

export default function FormulasPage() {
  const item = findNavItem("/formulas")!;
  return (
    <PlannedModuleCard
      item={item}
      highlights={[
        "Catálogo em web/content/formulas.ts (stub preservado até a Fase 8).",
        "Busca rápida, favoritos sincronizados e filtro por disciplina.",
        "Modo Cola de Prova A4 em duas colunas pronto para impressão (@media print).",
      ]}
    />
  );
}
