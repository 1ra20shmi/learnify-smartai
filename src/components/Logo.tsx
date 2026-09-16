import { Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";

export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span className="bg-hero-gradient text-primary-foreground flex size-9 items-center justify-center rounded-xl shadow-glow">
        <Sparkles className="size-5" />
      </span>
      {!compact && (
        <span className="font-display text-lg font-bold tracking-tight">
          Learnify<span className="text-accent"> AI</span>
        </span>
      )}
    </span>
  );
}
