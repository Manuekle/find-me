import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Button({
  children, className, variant = "primary", ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger" | "safe" }) {
  return (
    <button
      className={cn("btn", variant === "primary" && "btn-primary", variant === "secondary" && "btn-secondary",
        variant === "ghost" && "btn-ghost", variant === "danger" && "btn-danger", variant === "safe" && "btn-safe",
        className)}
      {...props}
    >
      {children}
    </button>
  );
}

export function LinkButton({
  children, className, variant = "primary", href,
}: { children: ReactNode; className?: string; variant?: "primary" | "secondary" | "ghost" | "danger" | "safe"; href: string }) {
  return (
    <a href={href} className={cn("btn", variant === "primary" && "btn-primary", variant === "secondary" && "btn-secondary",
      variant === "ghost" && "btn-ghost", variant === "danger" && "btn-danger", variant === "safe" && "btn-safe",
      className)}>
      {children}
    </a>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("card", className)}>{children}</div>;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="mb-4">
      <label className="label">{label}</label>
      {children}
      {hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

export function StatCard({ label, value, tone = "gray" }: { label: string; value: string | number; tone?: "gray" | "amber" | "green" | "blue" | "red" }) {
  return (
    <div className="card text-center">
      <div className={cn("text-3xl font-extrabold", tone === "amber" && "text-primary-strong",
        tone === "green" && "text-safe", tone === "blue" && "text-info", tone === "red" && "text-danger")}>
        {value}
      </div>
      <div className="mt-1 text-sm font-semibold text-ink-soft">{label}</div>
    </div>
  );
}

export function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <div className="card text-center py-10">
      <p className="text-lg font-bold">{title}</p>
      {body ? <p className="mt-1 text-ink-soft">{body}</p> : null}
    </div>
  );
}
