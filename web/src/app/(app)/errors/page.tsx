import type { Metadata } from "next";
import { PlannedModuleCard } from "@/components/layout/PlannedModuleCard";
import { findNavItem } from "@/lib/navigation";

export const metadata: Metadata = { title: "Caderno de Erros" };

export default function ErrorsPage() {
  const item = findNavItem("/errors")!;
  return (
    <PlannedModuleCard
      item={item}
      highlights={[
        "Fila diária de revisão espaçada com algoritmo SM-2 (notas 0 a 5).",
        "Classificação por SINAL, REGRA, CONCEITO, LIMITES, JACOBIANO e ALGEBRA.",
        "Persistência autenticada no Neon PostgreSQL via Prisma 7.",
      ]}
    />
  );
}
