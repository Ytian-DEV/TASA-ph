import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "border-white/10 bg-[#181C26] text-[#F3F5F8]",
        accent: "border-[#3B6EA5]/40 bg-[#3B6EA5]/15 text-[#A8C6E8]",
        success: "border-[#2E8B6E]/40 bg-[#2E8B6E]/15 text-[#7FD1B8]",
        warning: "border-[#B5893D]/40 bg-[#B5893D]/15 text-[#E3C17D]",
        destructive: "border-[#B84A4A]/40 bg-[#B84A4A]/15 text-[#E69A9A]",
        muted: "border-white/[0.08] bg-[#13161F] text-[#9AA3B2]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
