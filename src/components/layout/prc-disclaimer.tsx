import { ShieldAlert } from "lucide-react";
import { PRC_DISCLAIMER } from "@/lib/constants/agle";
import { cn } from "@/lib/utils";

interface PrcDisclaimerProps {
  variant?: "footer" | "banner";
  className?: string;
}

export function PrcDisclaimer({
  variant = "footer",
  className,
}: PrcDisclaimerProps) {
  if (variant === "banner") {
    return (
      <div
        role="note"
        className={cn(
          "flex items-start gap-3 rounded-xl border border-white/[0.08] bg-[#13161F] px-4 py-3 text-xs leading-relaxed text-[#9AA3B2]",
          className
        )}
      >
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B5893D]" />
        <p>{PRC_DISCLAIMER}</p>
      </div>
    );
  }

  return (
    <footer
      className={cn(
        "border-t border-white/[0.08] bg-[#0B0D12] py-6 text-xs text-[#646E80]",
        className
      )}
    >
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 sm:flex-row sm:items-center sm:px-6">
        <p className="max-w-3xl leading-relaxed text-[#9AA3B2]">{PRC_DISCLAIMER}</p>
        <p className="shrink-0 font-mono text-[11px] text-[#646E80]">
          Tasa v0.1 • Universal PRC Engine
        </p>
      </div>
    </footer>
  );
}
