import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/app/(frontend)/lib/utils";

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, leftIcon, children, ...props }, ref) => {
    const autoId = React.useId();
    const fieldId = props.id ?? autoId;
    const errorId = `${fieldId}-error`;
    return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label htmlFor={fieldId} className="text-sm font-medium text-zinc-200">{label}</label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none flex items-center justify-center z-10">
            {leftIcon}
          </div>
        )}
        <select
          ref={ref}
          className={cn(
            "w-full h-11 rounded-xl appearance-none",
            "bg-surface-2 border border-line-strong hover:border-white/25 text-sm text-white",
            "pl-4 pr-10",
            leftIcon && "pl-10",
            "transition-[border-color,box-shadow] duration-200 cursor-pointer",
            "[color-scheme:dark] [&>option]:bg-surface-2 [&>option]:text-white",
            error && "border-red-500/70",
            className
          )}
          {...props}
          id={fieldId}
          aria-invalid={error ? true : props["aria-invalid"]}
          aria-describedby={error ? errorId : props["aria-describedby"]}
        >
          {children}
        </select>
        <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-400 flex items-center justify-center">
          <ChevronDown className="h-4 w-4" />
        </div>
      </div>
      {error && <p id={errorId} role="alert" className="text-xs text-red-400 mt-0.5">{error}</p>}
    </div>
    );
  }
);
Select.displayName = "Select";
