import type { SVGProps } from "react";

type MathIconProps = SVGProps<SVGSVGElement>;

/**
 * Ícones matemáticos SVG padronizados (viewBox 24×24, currentColor, traço consistente com Lucide).
 * Usados nos atalhos e no catálogo de símbolos da entrada matemática.
 */
function SvgFrame({ children, className, ...props }: MathIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {children}
    </svg>
  );
}

function MathGlyph({
  x = 12,
  y = 12,
  size = 11,
  italic = false,
  weight = 500,
  children,
}: {
  x?: number;
  y?: number;
  size?: number;
  italic?: boolean;
  weight?: number;
  children: string;
}) {
  return (
    <text
      x={x}
      y={y}
      fill="currentColor"
      stroke="none"
      fontSize={size}
      fontWeight={weight}
      fontStyle={italic ? "italic" : "normal"}
      fontFamily="var(--font-source-serif), Georgia, serif"
      textAnchor="middle"
      dominantBaseline="central"
    >
      {children}
    </text>
  );
}

/* ── Operações fundamentais ── */

export function FractionIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props}>
      <rect x="8.5" y="3.25" width="7" height="5.5" rx="1.25" />
      <line x1="4.5" y1="12" x2="19.5" y2="12" />
      <rect x="8.5" y="15.25" width="7" height="5.5" rx="1.25" />
    </SvgFrame>
  );
}

export function PowerIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props}>
      <MathGlyph x={9} y={14.8} size={15.5} italic weight={600}>
        x
      </MathGlyph>
      <rect x="14.2" y="3.2" width="6.8" height="6.8" rx="1.4" strokeWidth={1.7} />
    </SvgFrame>
  );
}

export function SubscriptIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props}>
      <MathGlyph x={9} y={9.8} size={15.5} italic weight={600}>
        x
      </MathGlyph>
      <rect x="14.2" y="13.8" width="6.8" height="6.8" rx="1.4" strokeWidth={1.7} />
    </SvgFrame>
  );
}

export function SqrtIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props} strokeWidth={1.8}>
      <path d="M2.5 13.5L5.8 13.5L9 20L13.2 5H21.2" />
      <rect x="14.6" y="9.8" width="5.8" height="5.8" rx="1.2" strokeOpacity="0.7" />
    </SvgFrame>
  );
}

export function NthRootIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props} strokeWidth={1.8}>
      <MathGlyph x={6.4} y={7.6} size={10.2} italic weight={600}>
        n
      </MathGlyph>
      <path d="M3.2 14L6.2 14L9.4 20.2L13.6 5.4H21.2" />
    </SvgFrame>
  );
}

export function AbsIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props}>
      <line x1="6.25" y1="4.5" x2="6.25" y2="19.5" />
      <MathGlyph x={12} y={12} size={12.5} italic>
        x
      </MathGlyph>
      <line x1="17.75" y1="4.5" x2="17.75" y2="19.5" />
    </SvgFrame>
  );
}

export function ParensIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props}>
      <path d="M8.5 4.75C5.75 7.5 5.75 16.5 8.5 19.25" />
      <path d="M15.5 4.75C18.25 7.5 18.25 16.5 15.5 19.25" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </SvgFrame>
  );
}

export function PlusMinusIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props}>
      <line x1="12" y1="4.75" x2="12" y2="13.25" />
      <line x1="7.75" y1="9" x2="16.25" y2="9" />
      <line x1="7.75" y1="18.25" x2="16.25" y2="18.25" />
    </SvgFrame>
  );
}

/* ── Constantes e símbolos ── */

export function PiIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props}>
      <line x1="5" y1="7.5" x2="19" y2="7.5" />
      <line x1="9.25" y1="7.5" x2="8.5" y2="17.75" />
      <path d="M15 7.5V16C15 17.3 15.9 18 17.1 17.6" />
    </SvgFrame>
  );
}

export function EulerIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props}>
      <MathGlyph x={12} y={12} size={19} italic weight={600}>
        e
      </MathGlyph>
    </SvgFrame>
  );
}

export function InfinityIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props}>
      <path d="M12 12C9.8 8.8 7.5 8 5.8 9.2C4.1 10.4 4.1 13.6 5.8 14.8C7.5 16 9.8 15.2 12 12C14.2 8.8 16.5 8 18.2 9.2C19.9 10.4 19.9 13.6 18.2 14.8C16.5 16 14.2 15.2 12 12Z" />
    </SvgFrame>
  );
}

export function ThetaIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props}>
      <ellipse cx="12" cy="12" rx="5.25" ry="7.25" />
      <line x1="7.1" y1="12" x2="16.9" y2="12" />
    </SvgFrame>
  );
}

export function DeltaIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props}>
      <path d="M12 4.75L19.5 18.75H4.5L12 4.75Z" />
    </SvgFrame>
  );
}

export function NablaSymbolIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props}>
      <path d="M4.5 5.25H19.5L12 19.25L4.5 5.25Z" />
    </SvgFrame>
  );
}

/* ── Funções ── */

function FunctionLabelIcon({
  label,
  size = 13.2,
  ...props
}: MathIconProps & { label: string; size?: number }) {
  return (
    <SvgFrame {...props}>
      <MathGlyph x={12} y={12} size={size} italic={false} weight={500}>
        {label}
      </MathGlyph>
    </SvgFrame>
  );
}

export const SinIcon = (p: MathIconProps) => <FunctionLabelIcon label="sin" {...p} />;
export const CosIcon = (p: MathIconProps) => <FunctionLabelIcon label="cos" {...p} />;
export const TanIcon = (p: MathIconProps) => <FunctionLabelIcon label="tan" {...p} />;
export const LogIcon = (p: MathIconProps) => <FunctionLabelIcon label="log" size={12.8} {...p} />;
export const LnIcon = (p: MathIconProps) => <FunctionLabelIcon label="ln" size={14} {...p} />;

export function ExpIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props}>
      <MathGlyph x={8.6} y={14.2} size={15.5} italic weight={600}>
        e
      </MathGlyph>
      <MathGlyph x={16.4} y={7.2} size={11.5} italic weight={600}>
        x
      </MathGlyph>
    </SvgFrame>
  );
}

/* ── Cálculo diferencial (proporções ópticas ampliadas para legibilidade em botões compactos) ── */

export function DerivativeIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props} strokeWidth={1.8}>
      <MathGlyph x={12} y={5.6} size={11.6} italic weight={600}>
        d
      </MathGlyph>
      <line x1="2.75" y1="12" x2="21.25" y2="12" />
      <MathGlyph x={12} y={18.3} size={11.2} italic weight={600}>
        dx
      </MathGlyph>
    </SvgFrame>
  );
}

export function SecondDerivativeIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props} strokeWidth={1.8}>
      <MathGlyph x={10.4} y={6.2} size={10.8} italic weight={600}>
        d
      </MathGlyph>
      <MathGlyph x={16.2} y={3.8} size={7.8} weight={700}>
        2
      </MathGlyph>
      <line x1="2.25" y1="12" x2="21.75" y2="12" />
      <MathGlyph x={10.2} y={18.5} size={10.5} italic weight={600}>
        dx
      </MathGlyph>
      <MathGlyph x={18.4} y={15.8} size={7.5} weight={700}>
        2
      </MathGlyph>
    </SvgFrame>
  );
}

export function PartialIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props} strokeWidth={1.8}>
      <MathGlyph x={12} y={5.8} size={12.2} italic weight={600}>
        ∂
      </MathGlyph>
      <line x1="2.75" y1="12" x2="21.25" y2="12" />
      <MathGlyph x={12} y={18.3} size={11.4} italic weight={600}>
        ∂x
      </MathGlyph>
    </SvgFrame>
  );
}

export function LimitIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props}>
      <MathGlyph x={12} y={7.6} size={13} weight={700}>
        lim
      </MathGlyph>
      <MathGlyph x={12} y={17.8} size={9.4} italic weight={600}>
        x→a
      </MathGlyph>
    </SvgFrame>
  );
}

export function OneSidedLimitIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props}>
      <MathGlyph x={12} y={7.6} size={13} weight={700}>
        lim
      </MathGlyph>
      <MathGlyph x={12} y={17.9} size={8.9} italic weight={600}>
        x→a⁺
      </MathGlyph>
    </SvgFrame>
  );
}

/* ── Cálculo integral ── */

function IntegralPath({ x = 12 }: { x?: number }) {
  return (
    <path
      d={`M${x + 2.6} 4.2C${x + 2} 2.8 ${x + 0.5} 3.1 ${x + 0.3} 5.2L${x - 0.3} 18.8C${x - 0.5} 20.9 ${x - 2} 21.2 ${x - 2.6} 19.8`}
    />
  );
}

export function IntegralIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props} strokeWidth={1.85}>
      <IntegralPath x={12} />
    </SvgFrame>
  );
}

export function DefiniteIntegralIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props} strokeWidth={1.8}>
      <IntegralPath x={9.2} />
      <MathGlyph x={16.8} y={5.6} size={9.8} italic weight={600}>
        b
      </MathGlyph>
      <MathGlyph x={15.6} y={19.2} size={9.8} italic weight={600}>
        a
      </MathGlyph>
    </SvgFrame>
  );
}

export function DoubleIntegralIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props} strokeWidth={1.8}>
      <IntegralPath x={8.5} />
      <IntegralPath x={15.5} />
    </SvgFrame>
  );
}

export function TripleIntegralIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props} strokeWidth={1.7}>
      <IntegralPath x={5.8} />
      <IntegralPath x={12} />
      <IntegralPath x={18.2} />
    </SvgFrame>
  );
}

export function ContourIntegralIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props} strokeWidth={1.8}>
      <IntegralPath x={12} />
      <circle cx="12" cy="12" r="4" />
    </SvgFrame>
  );
}

/* ── Séries e cálculo vetorial ── */

export function SumIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props} strokeWidth={1.85}>
      <path d="M18.2 5H6.2L13.4 12L6.2 19H18.2" />
    </SvgFrame>
  );
}

export function ProductIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props} strokeWidth={1.85}>
      <line x1="4.75" y1="5.25" x2="19.25" y2="5.25" />
      <line x1="8.25" y1="5.25" x2="8.25" y2="19.25" />
      <line x1="15.75" y1="5.25" x2="15.75" y2="19.25" />
    </SvgFrame>
  );
}

export function VectorIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props} strokeWidth={1.8}>
      <line x1="6.5" y1="5.8" x2="17.5" y2="5.8" />
      <path d="M14.7 3.4L17.5 5.8L14.7 8.2" />
      <MathGlyph x={12} y={15.2} size={14.5} italic weight={600}>
        v
      </MathGlyph>
    </SvgFrame>
  );
}

export function MatrixIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props} strokeWidth={1.8}>
      <path d="M7.25 3.75H4.25V20.25H7.25" />
      <path d="M16.75 3.75H19.75V20.25H16.75" />
      <circle cx="9.25" cy="8.75" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="14.75" cy="8.75" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="9.25" cy="15.25" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="14.75" cy="15.25" r="1.4" fill="currentColor" stroke="none" />
    </SvgFrame>
  );
}

export function GradientIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props} strokeWidth={1.8}>
      <path d="M2.5 5.6H12.7L7.6 18L2.5 5.6Z" />
      <MathGlyph x={18} y={12.4} size={14.5} italic weight={600}>
        f
      </MathGlyph>
    </SvgFrame>
  );
}

export function DivergenceIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props} strokeWidth={1.75}>
      <path d="M1.8 6H10.6L6.2 17.5L1.8 6Z" />
      <circle cx="13" cy="12" r="1.45" fill="currentColor" stroke="none" />
      <MathGlyph x={18.8} y={12.4} size={14} weight={700}>
        F
      </MathGlyph>
    </SvgFrame>
  );
}

export function CurlIcon(props: MathIconProps) {
  return (
    <SvgFrame {...props} strokeWidth={1.7}>
      <path d="M1.6 6H9.8L5.7 17.5L1.6 6Z" />
      <path d="M10.9 9.5L15 14.5M15 9.5L10.9 14.5" strokeWidth={1.75} />
      <MathGlyph x={19.4} y={12.4} size={13.5} weight={700}>
        F
      </MathGlyph>
    </SvgFrame>
  );
}
