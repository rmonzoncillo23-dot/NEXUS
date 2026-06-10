import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<"textarea">
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-28 w-full rounded-md border border-slate-400 bg-white px-3.5 py-3 text-sm font-medium text-slate-950 shadow-[0_1px_2px_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.85)] outline-none transition-all placeholder:text-slate-400 hover:border-slate-500 hover:bg-slate-50/70 hover:shadow-[0_2px_12px_rgba(15,23,42,0.11)] focus-visible:border-blue-700 focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-blue-700/20 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export { Textarea };
