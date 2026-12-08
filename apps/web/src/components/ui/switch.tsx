"use client";

import React from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cn } from "@/lib/cn";

export interface AppleSwitchProps
  extends React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root> {
  tone?: "brand" | "ok";
}

export const AppleSwitch = React.forwardRef<
  React.ComponentRef<typeof SwitchPrimitive.Root>,
  AppleSwitchProps
>(({ className, tone = "brand", ...props }, ref) => (
  <SwitchPrimitive.Root
    ref={ref}
    className={cn(
      "peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50",
      "data-[state=unchecked]:bg-line-strong",
      tone === "ok" ? "data-[state=checked]:bg-ok" : "data-[state=checked]:bg-brand",
      className
    )}
    {...props}
  >
    <SwitchPrimitive.Thumb
      className={cn(
        "pointer-events-none block h-5 w-5 rounded-full bg-white shadow-[0_1px_3px_rgba(15,23,42,0.22)] ring-0 transition-transform duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]",
        "data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0"
      )}
    />
  </SwitchPrimitive.Root>
));
AppleSwitch.displayName = "AppleSwitch";
