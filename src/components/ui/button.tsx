"use client";

import { cn } from "@/lib/utils/cn";
import { Loader2 } from "lucide-react";
import React from "react";

type Variant = "puffy" | "soft" | "ghost" | "danger";
type Size = "sm" | "md" | "lg" | "icon";

export function Button({
  variant = "puffy",
  size = "md",
  loading,
  className,
  children,
  disabled,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}) {
  const sizes: Record<Size, string> = {
    sm: "px-4 py-1.5 text-xs",
    md: "px-5 py-2.5 text-sm",
    lg: "px-7 py-3.5 text-base",
    icon: "h-10 w-10 p-0",
  };
  const variants: Record<Variant, string> = {
    puffy: "btn-puffy",
    soft: "btn-soft",
    ghost:
      "inline-flex items-center justify-center gap-2 rounded-full font-bold text-muted-foreground hover:bg-muted transition-colors",
    danger:
      "inline-flex items-center justify-center gap-2 rounded-full font-bold bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-300 shadow-[0_3px_0_rgba(220,38,38,0.15)] active:translate-y-[2px] transition-all",
  };
  return (
    <button
      className={cn(variants[variant], sizes[size], className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}
