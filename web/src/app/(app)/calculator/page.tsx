import type { Metadata } from "next";
import { CalculatorPreview } from "@/components/calculator/CalculatorPreview";

export const metadata: Metadata = {
  title: "Calculadora (Preview)",
};

export default function CalculatorPage() {
  return <CalculatorPreview />;
}
