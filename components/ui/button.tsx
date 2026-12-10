import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-base font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a98445] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-[#a65e45] text-[#fcfaf5] hover:bg-[#8c4c36]",
        secondary:
          "bg-[#ece6da] text-[#1f211f] border border-[#dcd4c4] hover:bg-[#e1d9c9]",
        outline:
          "border border-[#1f211f]/25 bg-[#fcfaf5] text-[#1f211f] hover:bg-[#ece6da]",
        ghost: "text-[#1f211f] hover:bg-[#ece6da]/70",
        navy: "bg-[#1f211f] text-[#fcfaf5] hover:bg-[#323532]",
        destructive: "bg-[#a82c24] text-white hover:bg-[#8a231c]",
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
