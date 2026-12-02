import { Slot } from "@radix-ui/react-slot";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
export function Button({
  asChild,
  className,
  ...props
}: ComponentProps<"button"> & { asChild?: boolean }) {
  const Component = asChild ? Slot : "button";
  return (
    <Component
      className={cn(
        "inline-flex items-center justify-center rounded-lg bg-[#394ea1] px-5 py-3 font-medium text-white hover:bg-[#293b84]",
        className,
      )}
      {...props}
    />
  );
}
