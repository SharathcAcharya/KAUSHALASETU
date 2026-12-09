import * as React from "react";
import { cn } from "@/lib/utils";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => {
  return (
    <select
      ref={ref}
      className={cn(
        "flex min-h-11 w-full rounded-lg border border-[#d6c9b4] bg-white px-3.5 py-2 text-base text-[#1c2536] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9e4f28] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
});
Select.displayName = "Select";
