import Link from "next/link";
import type { ReactNode } from "react";
import { Sparkles, AlertTriangle, MailCheck } from "lucide-react";

/** Frame shared by every auth screen: one column, one job, no sidebar and
    no navigation. A signed-out person has exactly one task, and anything
    else on screen is a way to fail at it. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-8 px-5 py-12">
      <div className="flex flex-col gap-4">
        <Link
          href="/"
          className="flex w-fit items-center gap-2 rounded-(--radius-md) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent-soft)"
        >
          <span className="flex size-9 items-center justify-center rounded-(--radius-xl) bg-(--color-accent)/10">
            <Sparkles className="size-5 text-(--color-accent)" aria-hidden />
          </span>
          <span className="font-display text-lg font-semibold tracking-(--letter-spacing-title)">
            Novus
          </span>
        </Link>

        <div>
          <h1 className="font-display text-[26px] font-semibold leading-tight tracking-(--letter-spacing-display) text-balance">
            {title}
          </h1>
          <p className="mt-1.5 text-[14px] leading-snug text-(--color-text-tertiary)">
            {subtitle}
          </p>
        </div>
      </div>

      {children}

      {footer && (
        <div className="text-[13.5px] text-(--color-text-tertiary)">{footer}</div>
      )}
    </main>
  );
}

/** A failure that belongs to the whole form rather than one field. */
export function FormError({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-(--radius-lg) border border-(--color-danger-border) bg-(--color-danger-soft) p-3 text-[13.5px] text-(--color-danger-text)"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </div>
  );
}

/** Confirmation that something was sent, and what to do next. */
export function FormNotice({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded-(--radius-lg) border border-(--color-border) bg-(--color-surface-raised) p-3.5 text-[13.5px] leading-snug text-(--color-text-secondary)"
    >
      <MailCheck className="mt-0.5 size-4 shrink-0 text-(--color-accent-text)" aria-hidden />
      <span>{children}</span>
    </div>
  );
}

export function AuthLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded font-semibold text-(--color-accent-text) underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent-soft)"
    >
      {children}
    </Link>
  );
}
