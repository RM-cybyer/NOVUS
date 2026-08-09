"use client";

import { useId, useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface AuthFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id"> {
  label: string;
  error?: string;
  /** Shown under the field before anything goes wrong. Stating the rule
      up front beats revealing it as an error after a failed submit. */
  hint?: string;
}

export function AuthField({ label, error, hint, className, type, ...props }: AuthFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const [revealed, setRevealed] = useState(false);

  const isPassword = type === "password";
  const inputType = isPassword && revealed ? "text" : type;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium text-(--color-text-secondary)">
        {label}
      </label>

      <div className="relative">
        <input
          {...props}
          id={id}
          type={inputType}
          aria-invalid={error ? true : undefined}
          aria-describedby={cn(error && errorId, hint && !error && hintId) || undefined}
          className={cn(
            "min-h-11 w-full rounded-(--radius-lg) border bg-(--color-surface) px-3.5",
            "text-[15px] text-(--color-text-primary) placeholder:text-(--color-text-muted)",
            "outline-none transition-colors duration-(--duration-fast)",
            "focus-visible:border-(--color-border-focus) focus-visible:ring-2 focus-visible:ring-(--color-accent-soft)",
            error ? "border-(--color-danger-border)" : "border-(--color-border)",
            isPassword && "pr-11",
            className,
          )}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            /* Lets someone check a typo instead of retyping a long
               password blind, which is where most sign-ins are abandoned. */
            aria-label={revealed ? "Ocultar contraseña" : "Mostrar contraseña"}
            className={cn(
              "absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center",
              "rounded-(--radius-md) text-(--color-text-tertiary)",
              "transition-colors duration-(--duration-fast) hover:text-(--color-text-secondary)",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent-soft)",
            )}
          >
            {revealed ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          </button>
        )}
      </div>

      {error ? (
        <p id={errorId} role="alert" className="text-[12.5px] text-(--color-danger-text)">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-[12.5px] text-(--color-text-muted)">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
