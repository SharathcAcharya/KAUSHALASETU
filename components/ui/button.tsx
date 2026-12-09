import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-base font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9e4f28] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-[#9e4f28] text-white hover:bg-[#833f1e] shadow-xs",
        secondary:
          "bg-[#f2ece1] text-[#1c2536] border border-[#e2d8c8] hover:bg-[#e7decb]",
        outline:
          "border border-[#1c2536]/25 bg-white text-[#1c2536] hover:bg-[#f2ece1]",
        ghost: "text-[#1c2536] hover:bg-[#f2ece1]",
        navy: "bg-[#1c2536] text-white hover:bg-[#2a364d] shadow-xs",
        destructive: "bg-[#b42318] text-white hover:bg-[#911c13]",
      },
      size: {
        default: "min-h-11 px-5 py-2.5",
        sm: "min-h-9 px-3.5 py-1.5 text-sm",
        lg: "min-h-12 px-6 py-3 text-lg",
        icon: "h-11 w-11",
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
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
