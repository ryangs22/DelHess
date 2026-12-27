import type { Metadata } from "next";
import { PlannedModuleCard } from "@/components/layout/PlannedModuleCard";
import { findNavItem } from "@/lib/navigation";

export const metadata: Metadata = { title: "Tutor IA" };

export default function TutorPage() {
  const item = findNavItem("/tutor")!;
  return (
    <PlannedModuleCard
      item={item}
      highlights={[
        "Gemini integrado via Vercel AI SDK usando GEMINI_API_KEY padronizada.",
        "Tool calling obrigatório no SymPy para qualquer cálculo.",
        "Separação visual permanente entre resultados verificados e explicações da IA.",
      ]}
    />
  );
}
