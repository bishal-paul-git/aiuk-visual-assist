import { forwardRef, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cx } from "./cx";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "navy" | "brand";
export type ButtonSize = "sm" | "md" | "lg";

const BASE =
  "inline-flex items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const SIZES: Record<ButtonSize, string> = { sm: "h-7 px-2.5 text-xs", md: "h-9 px-3.5 text-sm", lg: "h-11 px-4 text-[15px]" };
const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-brand text-white hover:bg-brand-ink",
  secondary: "border border-line-strong bg-surface text-ink hover:bg-surface-2",
  ghost: "text-ink-2 hover:bg-surface-2",
  danger: "bg-danger text-white hover:brightness-95",
  navy: "bg-navy text-white hover:bg-navy-2",
  /** The client's own colour (customer screens). */
  brand: "text-white hover:brightness-95",
};

/** The class list alone, for links styled as buttons. */
export function buttonClass(variant: ButtonVariant = "secondary", size: ButtonSize = "md", className?: string): string {
  return cx(BASE, SIZES[size], VARIANTS[variant], className);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner, sets aria-busy and disables the button. The label stays, so the width does not jump. */
  loading?: boolean;
  /** Only with variant="brand": the client's colour. */
  brandColor?: string;
  icon?: ReactNode;
  /** Stretch to the container (forms, sheets). */
  block?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "md", loading = false, brandColor, icon, block, className, children, disabled, type = "button", style, ...rest },
  ref,
) {
  const brandStyle: CSSProperties | undefined = variant === "brand" && brandColor ? { background: brandColor, ...style } : style;
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(buttonClass(variant, size), block && "w-full", className)}
      style={brandStyle}
      {...rest}
    >
      {loading ? <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** The accessible name: required, because there is no visible text. */
  label: string;
  children: ReactNode;
  variant?: "ghost" | "secondary" | "onDark";
  size?: "sm" | "md";
}

/** A square control with an icon only. Always 44px on touch screens. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton({ label, children, variant = "ghost", size = "md", className, type = "button", ...rest }, ref) {
  const variants = {
    ghost: "text-ink-2 hover:bg-surface-2",
    secondary: "border border-line-strong bg-surface text-ink hover:bg-surface-2",
    onDark: "text-white hover:bg-white/10 focus-visible:outline-white",
  };
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-full transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        "min-h-11 min-w-11 lg:min-h-0 lg:min-w-0",
        size === "sm" ? "lg:size-8" : "lg:size-9",
        variants[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
});
