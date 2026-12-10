"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

/**
 * One « Plus de détails » per step (create_redesign_spec.md §3.2). On a phone
 * a step shows what it must have answered and at most three optional fields;
 * the rest stays where it is in the form and is folded until asked for. From
 * `sm` nothing is folded and the button is not shown: the desktop form is the
 * one it was.
 *
 * `held` opens it without a tap: a folded field that already carries an
 * answer (a resumed draft, the assistant) or an error must never be out of
 * sight.
 */
export interface Details {
  id: string;
  open: boolean;
  toggle: () => void;
}

export function useDetails(held: boolean): Details {
  const id = useId();
  const [asked, setAsked] = useState(false);
  return { id, open: asked || held, toggle: () => setAsked((value) => !value) };
}

/** Class for a field the step folds on a phone. */
export const folded = (details: Details) => (details.open ? undefined : "max-sm:hidden");

/** A block of folded fields; `className` keeps the step's own spacing. */
export function Folded({
  details,
  className,
  children,
}: {
  details: Details;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div data-details={details.id} className={cn(className, folded(details))}>
      {children}
    </div>
  );
}

/** The step's one button. It names what it opens, so it is not a mystery. */
export function DetailsToggle({ details, hint }: { details: Details; hint: string }) {
  const t = useTranslations("create.details");
  return (
    <button
      type="button"
      data-details-toggle
      aria-expanded={details.open}
      onClick={details.toggle}
      className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-dashed border-border px-3 py-2 text-left sm:hidden"
    >
      <span className="min-w-0">
        <span className="block text-sm font-medium">{t(details.open ? "less" : "more")}</span>
        {!details.open && (
          <span className="block text-xs text-muted-foreground">{hint}</span>
        )}
      </span>
      <ChevronDown
        className={cn("h-4 w-4 shrink-0 transition-transform", details.open && "rotate-180")}
        aria-hidden
      />
    </button>
  );
}
