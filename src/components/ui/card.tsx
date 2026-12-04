import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Does the caller size this at the base breakpoint? Only an unprefixed utility
 * counts: `sm:p-5` leaves the phone default alone, `p-0` or `gap-0` does not.
 */
function sizes(className: string | undefined, pattern: RegExp): boolean {
  return !!className && className.split(/\s+/).some((token) => pattern.test(token));
}

// `gap-4` sets both axes, `gap-x-4` and `gap-y-4` one each; `ps-*` / `pe-*` are
// the logical sides, which `px-*` does not replace in tailwind-merge.
const GAP = /^gap-(?![xy]-)/;
const GAP_X = /^gap-x-/;
const GAP_Y = /^gap-y-/;
const TOP = /^p[ty]?-/;
const BOTTOM = /^p[by]?-/;
const LEFT = /^p[lxs]?-/;
const RIGHT = /^p[rxe]?-/;

/**
 * The phone gets 12px, `sm` and up the 24px the primitives always had
 * (mobile_density_spec.md §2) — but only where the caller left the value to
 * the primitive. A caller's own `gap-0` or `p-4` meant every width before
 * 2.108.0, and it still does: emitting `sm:gap-6` beside it let the 24px back
 * in from `sm`, so a `gap-0 space-y-4` card had 40px between its blocks on a
 * computer and a `p-0` table card a 24px band above and below (§9).
 */
function fromSm(
  className: string | undefined,
  start: RegExp,
  end: RegExp,
  both: string,
  startOnly: string,
  endOnly: string
): string | undefined {
  const sizedStart = sizes(className, start);
  const sizedEnd = sizes(className, end);
  if (!sizedStart && !sizedEnd) return both;
  if (!sizedStart) return startOnly;
  if (!sizedEnd) return endOnly;
  return undefined;
}

/**
 * `sm:gap-6`, or the axis the caller did not size, or nothing. A card is a
 * column, so the row gap is the one that shows: `gap-x-4` alone leaves it to
 * the primitive.
 */
function gapFromSm(className: string | undefined): string | undefined {
  if (sizes(className, GAP)) return undefined;
  return fromSm(className, GAP_X, GAP_Y, "sm:gap-6", "sm:gap-x-6", "sm:gap-y-6");
}

/** `sm:px-6`, or the side the caller did not size, or nothing. */
const sidePadding = (className: string | undefined) =>
  fromSm(className, LEFT, RIGHT, "sm:px-6", "sm:pl-6", "sm:pr-6");

function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card"
      className={cn(
        "bg-card text-card-foreground flex flex-col gap-3 rounded-xl border py-3 shadow-sm",
        gapFromSm(className),
        fromSm(className, TOP, BOTTOM, "sm:py-6", "sm:pt-6", "sm:pb-6"),
        className,
      )}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-2 px-3 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-3 sm:[.border-b]:pb-6",
        sidePadding(className),
        className,
      )}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn("leading-none font-semibold", className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
        className,
      )}
      {...props}
    />
  );
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-content"
      className={cn("px-3", sidePadding(className), className)}
      {...props}
    />
  );
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "flex items-center px-3 [.border-t]:pt-3 sm:[.border-t]:pt-6",
        sidePadding(className),
        className,
      )}
      {...props}
    />
  );
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
};
