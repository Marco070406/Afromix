import * as React from "react";
import { cn } from "@/app/(frontend)/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, leftIcon, rightIcon, ...props }, ref) => {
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
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none flex items-center justify-center">
            {leftIcon}
          </div>
        )}
        <input
          ref={ref}
          style={{
            paddingLeft: leftIcon ? "44px" : "16px",
            paddingRight: rightIcon ? "44px" : "16px",
            ...props.style,
          }}
          className={cn(
            "w-full h-11 rounded-xl bg-surface-2 border border-line-strong text-sm text-white placeholder:text-zinc-500",
            "transition-[border-color,box-shadow] duration-200",
            error && "border-red-500/70",
            className
          )}
          {...props}
          id={fieldId}
          aria-invalid={error ? true : props["aria-invalid"]}
          aria-describedby={error ? errorId : props["aria-describedby"]}
        />
        {rightIcon && (
          <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center justify-center">
            {rightIcon}
          </div>
        )}
      </div>
      {error && <p id={errorId} role="alert" className="text-xs text-red-400 mt-0.5">{error}</p>}
    </div>
    );
  }
);
Input.displayName = "Input";
