import type { Metadata } from "next";
import { PlannedModuleCard } from "@/components/layout/PlannedModuleCard";
import { findNavItem } from "@/lib/navigation";

export const metadata: Metadata = { title: "Progresso" };

export default function DashboardPage() {
  const item = findNavItem("/dashboard")!;
  return (
    <PlannedModuleCard
      item={item}
      highlights={[
        "Resumo objetivo de aulas concluídas e revisões pendentes.",
        "Distribuição dos erros registrados por categoria.",
        "Acesso rápido aos gráficos salvos e histórico recente.",
      ]}
    />
  );
}
