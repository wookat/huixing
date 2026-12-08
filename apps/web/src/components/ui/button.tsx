"use client";

import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-semibold transition-[transform,background-color,border-color,color,box-shadow] duration-150 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
  {
    variants: {
      variant: {
        primary: "bg-brand text-white hover:bg-brand-hover shadow-[0_1px_2px_rgba(0,108,228,0.22)]",
        secondary: "bg-surface text-ink border border-line-strong hover:bg-subtle",
        soft: "bg-brand-soft text-brand border border-brand-border/60 hover:bg-brand/15",
        ghost: "bg-transparent text-ink-2 hover:bg-subtle hover:text-ink",
        danger: "bg-err text-white hover:opacity-92",
      },
      size: {
        xs: "h-7 px-2.5 text-xs rounded-lg",
        sm: "h-8 px-3 text-[13px] rounded-[9px]",
        md: "h-10 px-4 text-sm rounded-[10px]",
        lg: "h-11 px-5 text-[15px] rounded-xl",
        icon: "h-9 w-9 rounded-full p-0",
      },
      pill: {
        true: "rounded-full",
        false: "",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
      pill: false,
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, pill, type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(buttonVariants({ variant, size, pill }), className)}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
