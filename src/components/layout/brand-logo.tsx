import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  href?: string;
  className?: string;
  subtitle?: string;
}

export function BrandLogo({
  href = "/",
  className,
  subtitle = "Board Exam Simulator",
}: BrandLogoProps) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5 group", className)}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-[#181C26] text-xs font-semibold tracking-tight text-[#F3F5F8] transition-colors group-hover:border-[#3B6EA5]/60">
        T
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-sm font-semibold tracking-tight text-[#F3F5F8]">
          Tasa
        </span>
        {subtitle ? (
          <span className="text-[11px] font-normal text-[#646E80]">
            {subtitle}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
