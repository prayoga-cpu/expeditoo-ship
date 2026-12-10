"use client";

import React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import type { NotificationType } from "../types";

interface NotificationItemProps {
  id: string;
  type: NotificationType;
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  // Accept either a rendered node or a component reference (e.g. lucide icon)
  icon: React.ElementType | React.ReactNode;
  link?: string;
  action?: {
    label: string;
    href: string;
  };
  onDismiss?: () => void;
}

const typeColors: Record<NotificationType, string> = {
  message: "tone-info",
  offer_received: "tone-info",
  offer_accepted: "tone-success",
  offer_rejected: "tone-neutral",
  offer_declined: "tone-neutral",
  offer_invalidated: "tone-warning",
  listing_expired: "tone-warning",
  listing_awaiting_choice: "tone-info",
  listing_posted: "tone-success",
  listing: "tone-info",
  delivery: "tone-success",
  shipment_update: "tone-success",
  shipment_assigned: "tone-info",
  shipment_cancelled: "tone-danger",
  // The job is not off — it is back on the board — so this is not a red one.
  shipment_withdrawn: "tone-warning",
  job_reopened: "tone-info",
  carrier_application: "tone-warning",
  review: "tone-warning",
  payment: "tone-success",
};

/**
 * The dismiss button. On a mouse it appears with the row's hover or the
 * keyboard's focus, as before. A phone or a tablet has no hover, so there it
 * is always shown, muted, with a 32px target around its 16px cross (negative
 * margins keep the row's height) — hidden until hover it was never reachable
 * by touch (mobile_density_spec.md §9.7).
 */
export const DISMISS_CLASS = cn(
  "p-1 -mr-1 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 hover:text-destructive",
  "max-sm:flex max-sm:size-8 max-sm:-my-1.5 max-sm:-mr-2 max-sm:items-center max-sm:justify-center max-sm:text-muted-foreground max-sm:opacity-100",
  "pointer-coarse:flex pointer-coarse:size-8 pointer-coarse:-my-1.5 pointer-coarse:-mr-2 pointer-coarse:items-center pointer-coarse:justify-center pointer-coarse:text-muted-foreground pointer-coarse:opacity-100",
);

/**
 * The unread dot. With a mouse it sits in the row's top-right corner as it
 * always did. Wherever the dismiss cross is always shown (a phone, or a touch
 * screen of any width, as above) that corner is the cross's, so the dot moves
 * to the row's left edge, level with the icon, clear of it; it never takes a
 * tap (mobile_density_spec.md §9.8).
 */
export const UNREAD_DOT_CLASS = cn(
  "pointer-events-none absolute top-3 right-3 size-2 rounded-full bg-primary sm:top-4 sm:right-4",
  "max-sm:top-7 max-sm:right-auto max-sm:left-0.5",
  "sm:pointer-coarse:top-8 sm:pointer-coarse:right-auto sm:pointer-coarse:left-1.5",
);

export function NotificationItem({
  id: _id,
  type,
  title,
  description,
  timestamp,
  read,
  icon,
  link,
  action,
  onDismiss,
}: NotificationItemProps) {
  const router = useRouter();
  const t = useTranslations("notifications.types");
  const tItem = useTranslations("notifications");

  const handleClick = () => {
    if (link) {
      router.push(link);
    }
  };

  return (
    <div
      onClick={handleClick}
      // 12px on a phone, where the list is edge-to-edge rows (RowList) and
      // the text sits 12px from the screen; 16px from `sm`, as before.
      className={cn(
        "group relative flex gap-3 rounded-lg border border-border bg-card p-3 transition-colors sm:gap-4 sm:p-4",
                link && "cursor-pointer hover:bg-muted/40",
      )}
    >
      <div
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-md",
          !read
            ? "bg-muted text-foreground"
            : "bg-muted text-muted-foreground",
        )}
      >
        {React.isValidElement(icon)
          ? // Already a rendered React element
          icon
          : // icon may be a component (function or forwardRef object) or a primitive
          (() => {
            const Icon = icon as React.ElementType | undefined;
            if (!Icon) return null;
            return <Icon className="w-5 h-5" />;
          })()}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-3 mb-1.5">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <h3
              className={cn(
                "font-semibold text-sm leading-tight",
                !read ? "text-foreground" : "text-foreground/90",
              )}
            >
              {title}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Badge
              variant="secondary"
              className={cn(
                "text-xs font-medium px-2 py-0.5",
                typeColors[type],
              )}
            >
              {/* The server sends more types than this list names; an
                  unknown one reads « Notification », never a raw key. */}
              {t.has(type) ? t(type) : t("other")}
            </Badge>
            {onDismiss && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onDismiss();
                }}
                aria-label={tItem("dismiss")}
                className={DISMISS_CLASS}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <p
          className={cn(
            "text-sm leading-relaxed mb-2 line-clamp-2",
            read ? "text-muted-foreground" : "text-foreground/80",
          )}
        >
          {description}
        </p>

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground font-medium">
            {timestamp}
          </span>
          {action && (
            <Link href={action.href} onClick={(e) => e.stopPropagation()}>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-3 text-xs font-medium"
              >
                {action.label}
              </Button>
            </Link>
          )}
        </div>
      </div>

      {!read && (
        <div className={UNREAD_DOT_CLASS} aria-hidden />
      )}
    </div>
  );
}
