import { cn } from "@/lib/utils/cn";
import React from "react";

export function EmptyState({
  emoji = <img src="/cats/cat-bow.png" alt="" className="h-12 w-12 object-contain" />,
  title,
  hint,
  action,
  className,
}: {
  emoji?: React.ReactNode;
  title: string;
  hint?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 py-14 text-center", className)}>
      <div className="flex h-20 w-20 animate-float items-center justify-center rounded-4xl bg-gradient-to-br from-fam-softpink to-fam-lavender text-4xl shadow-puffy-sm dark:from-fam-dark dark:to-fam-muted">
        {emoji}
      </div>
      <p className="text-base font-extrabold">{title}</p>
      {hint && <p className="max-w-xs text-sm text-muted-foreground">{hint}</p>}
      {action}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton h-24 w-full", className)} />;
}
