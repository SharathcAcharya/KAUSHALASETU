import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-sm border px-2.5 py-0.5 text-xs sm:text-sm font-medium",
  {
    variants: {
      variant: {
        default: "border-[#dcd4c4] bg-[#ece6da] text-[#1f211f]",
        primary: "border-[#a65e45]/30 bg-[#a65e45]/10 text-[#8c4c36]",
        accent: "border-[#a98445]/35 bg-[#f2ead8] text-[#7a5d27]",
        success: "border-[#2c6848]/25 bg-[#e7f3ec] text-[#225238]",
        warning: "border-[#9c6316]/30 bg-[#fbf1dc] text-[#7d4e10]",
        danger: "border-[#a82c24]/25 bg-[#fbeae9] text-[#8a231c]",
        navy: "border-[#1f211f] bg-[#1f211f] text-[#fcfaf5]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
