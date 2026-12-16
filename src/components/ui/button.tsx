import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../shared/utils";
import type { ComponentProps } from "react";
export const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-xl font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "course-link",
        chip: "chip",
        chosen: "chip selected",
      },
    },
    defaultVariants: { variant: "default" },
  },
);
export function Button({
  className,
  variant,
  ...props
}: ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return (
    <button
      {...props}
      data-slot="button"
      className={cn(buttonVariants({ variant }), className)}
    />
  );
}
