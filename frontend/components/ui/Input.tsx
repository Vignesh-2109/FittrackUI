"use client";

import type { InputHTMLAttributes } from "react";

import { cn } from "@/lib/cn";
import { fieldInputClass, fieldLabelClass } from "@/lib/field-styles";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  className?: string;
}

export function Input({ label, error, className = "", id, ...rest }: InputProps): JSX.Element {
  const inputId = id ?? rest.name;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={inputId} className={fieldLabelClass}>
        {label}
      </label>
      <input id={inputId} className={cn(fieldInputClass, error && "border-danger/50 focus:border-danger/60 focus:ring-danger/20")} {...rest} />
      {error ? (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
