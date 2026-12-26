"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input, type InputProps } from "@/app/(frontend)/components/ui/input";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

type PasswordInputProps = Omit<InputProps, "type" | "rightIcon">;

/** Champ mot de passe avec un bouton pour l'afficher. */
export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>((props, ref) => {
  const { tr } = useI18n();
  const [visible, setVisible] = React.useState(false);
  return (
    <Input
      ref={ref}
      {...props}
      type={visible ? "text" : "password"}
      rightIcon={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          aria-label={tr("Afficher le mot de passe", "Show password")}
          className="hit-area flex h-6 w-6 items-center justify-center text-muted hover:text-white"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      }
    />
  );
});
PasswordInput.displayName = "PasswordInput";
