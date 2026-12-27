import type { SVGProps } from "react";

interface NablaIconProps extends SVGProps<SVGSVGElement> {
  /** Peso visual do traço em unidades do viewBox 24×24. */
  strokeWidth?: number;
}

/**
 * Ícone SVG geométrico da marca DelHess representando o operador Nabla (∇).
 * Não depende de fonte ou caractere Unicode; adapta-se via currentColor.
 */
export function NablaIcon({
  className,
  strokeWidth = 1.9,
  ...props
}: NablaIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path
        d="M3.75 5.25H20.25L12 19.75L3.75 5.25Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <line
        x1="6.45"
        y1="5.25"
        x2="12.55"
        y2="16.1"
        stroke="currentColor"
        strokeWidth={Math.max(1.1, strokeWidth * 0.6)}
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
    </svg>
  );
}
