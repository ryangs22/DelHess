import type { Metadata } from "next";
import { PlannedModuleCard } from "@/components/layout/PlannedModuleCard";
import { findNavItem } from "@/lib/navigation";

export const metadata: Metadata = { title: "Aulas Guiadas" };

export default function LearnPage() {
  const item = findNavItem("/learn")!;
  return (
    <PlannedModuleCard
      item={item}
      highlights={[
        "5 a 8 guias curtos em MDX em web/content/lessons/.",
        "Cada aula conectada ao laboratório ou gráfico correspondente.",
        "Progresso salvo em localStorage para visitantes e no banco para logados.",
      ]}
    />
  );
}
