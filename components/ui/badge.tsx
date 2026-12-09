import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs sm:text-sm font-medium",
  {
    variants: {
      variant: {
        default: "border-[#e2d8c8] bg-[#f2ece1] text-[#1c2536]",
        primary: "border-[#9e4f28]/25 bg-[#9e4f28]/10 text-[#833f1e]",
        accent: "border-[#b88428]/30 bg-[#f5ebd6] text-[#7a5410]",
        success: "border-[#246a46]/25 bg-[#e7f5ed] text-[#1b5437]",
        warning: "border-[#a15c07]/25 bg-[#fef3c7] text-[#854d0e]",
        danger: "border-[#b42318]/25 bg-[#fee4e2] text-[#911c13]",
        navy: "border-[#1c2536]/20 bg-[#1c2536] text-white",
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
