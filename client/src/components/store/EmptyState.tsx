import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
  actionLabel?: string;
  actionHref?: string;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  actionLabel,
  actionHref,
  className,
}: EmptyStateProps) {
  return (
    <section
      className={cn(
        "flex flex-col items-center justify-center gap-4 rounded-card border border-border bg-surface px-6 py-12 text-center",
        className,
      )}
    >
      {icon ? (
        <div
          aria-hidden="true"
          className="flex h-14 w-14 items-center justify-center rounded-lg bg-sand text-primary"
        >
          {icon}
        </div>
      ) : null}
      <div className="flex max-w-md flex-col gap-1.5">
        <h2 className="text-h3 font-bold text-ink">{title}</h2>
        <p className="text-body text-muted">{description}</p>
      </div>
      {action ? (
        action
      ) : actionLabel && actionHref ? (
        <Link
          href={actionHref}
          className="inline-flex h-button min-h-touch items-center justify-center rounded-lg bg-primary px-6 text-body font-bold text-surface transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light"
        >
          {actionLabel}
        </Link>
      ) : null}
    </section>
  );
}
