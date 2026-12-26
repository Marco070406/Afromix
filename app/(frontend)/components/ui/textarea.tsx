import * as React from "react";
import { cn } from "@/app/(frontend)/lib/utils";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, ...props }, ref) => {
    const autoId = React.useId();
    const fieldId = props.id ?? autoId;
    const errorId = `${fieldId}-error`;
    return (
      <div className="flex w-full flex-col gap-1.5">
        {label && <label htmlFor={fieldId} className="text-sm font-medium text-zinc-200">{label}</label>}
        <textarea
          ref={ref}
          className={cn(
            "w-full resize-none rounded-xl border border-line-strong bg-surface-2 px-4 py-3 text-sm leading-relaxed text-white",
            "transition-[border-color,box-shadow] duration-200",
            error && "border-red-500/70",
            className
          )}
          {...props}
          id={fieldId}
          aria-invalid={error ? true : props["aria-invalid"]}
          aria-describedby={error ? errorId : props["aria-describedby"]}
        />
        {error && <p id={errorId} role="alert" className="text-xs text-red-400">{error}</p>}
      </div>
    );
  }
);
Textarea.displayName = "Textarea";
