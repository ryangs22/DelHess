import type { DetailedHTMLProps, HTMLAttributes } from "react";
import type { MathfieldElement } from "mathlive";

type MathFieldIntrinsicProps = DetailedHTMLProps<
  HTMLAttributes<MathfieldElement>,
  MathfieldElement
> & {
  "math-virtual-keyboard-policy"?: "auto" | "manual" | "sandboxed";
  "smart-mode"?: boolean;
  "smart-fence"?: boolean;
  placeholder?: string;
  readOnly?: boolean;
  disabled?: boolean;
};

// Necessário no React 19 para reconhecer o Web Component <math-field> no JSX.
declare module "react/jsx-runtime" {
  namespace JSX {
    interface IntrinsicElements {
      "math-field": MathFieldIntrinsicProps;
    }
  }
}

export {};
