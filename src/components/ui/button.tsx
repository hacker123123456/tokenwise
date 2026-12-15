import type { ComponentProps } from "react";
import { LoaderCircle } from "lucide-react";
import { cn } from "./cn";

const variants = {
  primary: "bg-teal-700 text-white hover:bg-teal-800",
  secondary: "bg-slate-900 text-white hover:bg-slate-700",
  ghost: "text-slate-800 hover:bg-slate-100",
};

const sizes = { sm: "px-3 py-2", md: "px-4 py-3", lg: "px-6 py-4" };

type Style = {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  className?: string;
};

// Links share presentation while keeping native navigation semantics.
export function buttonClasses({ variant = "primary", size = "md", className }: Style = {}) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60",
    variants[variant], sizes[size], className,
  );
}

type ButtonProps = ComponentProps<"button"> & Style & { loading?: boolean };

export function Button({
  variant, size, className, loading, disabled, children, type = "button", ...props
}: ButtonProps) {
  return (
    <button {...props} type={type} disabled={disabled || loading}
      aria-busy={loading || props["aria-busy"]}
      className={buttonClasses({ variant, size, className })}>
      {loading && <LoaderCircle aria-hidden size={16} className="motion-safe:animate-spin" />}
      {children}
    </button>
  );
}
