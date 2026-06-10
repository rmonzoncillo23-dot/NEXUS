import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeProps = React.ComponentProps<"span"> & {
  tone?: "green" | "amber" | "slate" | "red" | "blue";
};

const tones = {
  green: "border-emerald-300 bg-emerald-50 text-emerald-700",
  amber: "border-amber-300 bg-amber-50 text-amber-700",
  slate: "border-slate-300 bg-slate-100 text-slate-700",
  red: "border-red-300 bg-red-50 text-red-700",
  blue: "border-blue-300 bg-blue-50 text-blue-800",
};

export function Badge({ className, tone = "slate", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full border px-2.5 text-xs font-semibold shadow-[0_1px_1px_rgba(15,23,42,0.04)]",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
