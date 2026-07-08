"use client";

import { ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
}

const VARIANTS: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-gradient-to-r from-accent to-accent-2 text-white shadow-[0_0_0_1px_var(--glow-accent)] hover:shadow-[0_0_16px_var(--glow-accent)] hover:brightness-110",
  secondary: "bg-panel border border-panel-border hover:border-panel-border hover:bg-panel-border",
  ghost: "hover:bg-panel-border",
};

export default function Button({ variant = "secondary", className = "", ...props }: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
