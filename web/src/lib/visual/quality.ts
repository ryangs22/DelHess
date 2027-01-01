export type VisualQualityPreset = "low" | "medium" | "high";

export interface QualityBudget {
  preset: VisualQualityPreset;
  maxDpr: number;
  curveSamples1D: number;
  parametricSamples: number;
  contourGridSize: number;
  surfaceGridSize: number;
  vectorGrid2D: number;
  vectorGrid3D: number;
  particleCount: number;
}

export const QUALITY_BUDGETS: Record<VisualQualityPreset, QualityBudget> = {
  low: {
    preset: "low",
    maxDpr: 1.5,
    curveSamples1D: 280,
    parametricSamples: 320,
    contourGridSize: 56,
    surfaceGridSize: 36,
    vectorGrid2D: 11,
    vectorGrid3D: 5,
    particleCount: 220,
  },
  medium: {
    preset: "medium",
    maxDpr: 2,
    curveSamples1D: 480,
    parametricSamples: 520,
    contourGridSize: 84,
    surfaceGridSize: 56,
    vectorGrid2D: 15,
    vectorGrid3D: 6,
    particleCount: 450,
  },
  high: {
    preset: "high",
    maxDpr: 2,
    curveSamples1D: 760,
    parametricSamples: 800,
    contourGridSize: 112,
    surfaceGridSize: 80,
    vectorGrid2D: 19,
    vectorGrid3D: 7,
    particleCount: 750,
  },
};

export interface DeviceHints {
  deviceMemoryGb?: number;
  hardwareConcurrency?: number;
  viewportWidth?: number;
  prefersReducedMotion?: boolean;
}

export function recommendVisualQuality(hints: DeviceHints = {}): VisualQualityPreset {
  if (hints.prefersReducedMotion) return "low";
  if (typeof hints.deviceMemoryGb === "number" && hints.deviceMemoryGb <= 4) return "low";
  if (typeof hints.hardwareConcurrency === "number" && hints.hardwareConcurrency <= 4) return "low";
  if (typeof hints.viewportWidth === "number" && hints.viewportWidth < 768) return "low";
  if (typeof hints.viewportWidth === "number" && hints.viewportWidth >= 1440) return "high";
  return "medium";
}

export function getQualityBudget(preset: VisualQualityPreset): QualityBudget {
  return QUALITY_BUDGETS[preset];
}
