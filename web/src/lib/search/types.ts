import type { LucideIcon } from "lucide-react";

export type SearchAvailability = "available" | "preview" | "planned";

export interface MathConcept {
  id: string;
  name: string;
  aliases: string[];
  abbreviations: string[];
  symbols: string[];
  parentId?: string;
}

export interface SearchDestination {
  pathname: `/${string}`;
  query?: Record<string, string>;
}

export interface SearchModule {
  id: string;
  label: string;
  icon: LucideIcon;
  order: number;
}

export interface SearchFeature {
  id: string;
  title: string;
  description: string;
  moduleId: string;
  conceptIds: string[];
  destination: SearchDestination;
  icon: LucideIcon;
  availability: SearchAvailability;
}
