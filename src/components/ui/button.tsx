import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B6EA5]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0D12] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-[#3B6EA5] text-[#F3F5F8] hover:bg-[#4A7EB5] border border-[#4A7EB5]/40",
        secondary:
          "bg-[#181C26] text-[#F3F5F8] hover:bg-[#202634] border border-white/10",
        outline:
          "border border-white/12 bg-transparent text-[#F3F5F8] hover:bg-[#181C26]",
        ghost: "text-[#9AA3B2] hover:bg-[#181C26] hover:text-[#F3F5F8]",
        destructive:
          "bg-[#B84A4A] text-[#F3F5F8] hover:bg-[#C65757] border border-[#B84A4A]/50",
        success:
          "bg-[#2E8B6E] text-[#F3F5F8] hover:bg-[#369D7D] border border-[#2E8B6E]/50",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-11 rounded-lg px-6 text-sm",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
