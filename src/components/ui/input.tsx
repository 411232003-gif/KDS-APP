"use client";

import { cn } from "@/lib/utils/cn";
import React from "react";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn("input-soft", className)} {...props} />;
  }
);

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={cn("input-soft min-h-[90px] resize-none", className)} {...props} />;
  }
);

export function Field({
  label,
  error,
  children,
}: {
  label?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{label}</span>}
      {children}
      {error && <span className="block text-xs font-semibold text-red-500">{error}</span>}
    </label>
  );
}

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, ...props }, ref) {
    return <select ref={ref} className={cn("input-soft appearance-none", className)} {...props} />;
  }
);
