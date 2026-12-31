import { ButtonHTMLAttributes } from "react";
import { cn } from "../../utils/cn";

const VARIANTS = { primary: "btn-primary", secondary: "btn-secondary", ghost: "btn-ghost", danger: "btn-danger" };

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS;
  loading?: boolean;
}

export function Button({ variant = "secondary", loading, disabled, className, type = "button", children, ...rest }: ButtonProps) {
  return (
    <button type={type} className={cn("btn", VARIANTS[variant], className)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading && <span aria-hidden="true" className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />}
      {children}
    </button>
  );
}
