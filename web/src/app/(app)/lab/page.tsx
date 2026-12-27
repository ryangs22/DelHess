import type { Metadata } from "next";
import { PlannedModuleCard } from "@/components/layout/PlannedModuleCard";
import { findNavItem } from "@/lib/navigation";

export const metadata: Metadata = { title: "Laboratório Visual" };

export default function LabPage() {
  const item = findNavItem("/lab")!;
  return (
    <PlannedModuleCard
      item={item}
      viewportReady
      highlights={[
        "Polinômio de Taylor termo a termo com controle de grau n.",
        "Gradiente, derivada direcional e plano tangente em 3D.",
        "Divergente e rotacional com fluxo de partículas adaptável ao dispositivo.",
      ]}
    />
  );
}
