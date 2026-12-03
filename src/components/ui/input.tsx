import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-lg border border-white/10 bg-[#181C26] px-3 py-2 text-sm text-[#F3F5F8] placeholder:text-[#646E80] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B6EA5]/70 focus-visible:border-[#3B6EA5] disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
