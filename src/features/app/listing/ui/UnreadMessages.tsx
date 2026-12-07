"use client";

import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/**
 * « 2 messages non lus » on a request in « Mes demandes » (U10): the client
 * asked for a mark at the level of the request, not only the inbox's total.
 * Nothing renders at zero.
 *
 * The badge goes inside a row that is already a link to the job; the link
 * form goes where a row has room outside its own link, and opens the inbox on
 * this request's conversations (`?listing=`).
 */
export function UnreadBadge({ count, className }: { count?: number; className?: string }) {
  const t = useTranslations("myJobs");
  if (!count) return null;
  return (
    <Badge data-testid="unread-badge" className={cn("tone-info gap-1", className)}>
      <MessageCircle className="h-3 w-3" aria-hidden />
      {t("unread", { count })}
    </Badge>
  );
}

export function UnreadMessagesLink({ jobId, count }: { jobId: string; count?: number }) {
  const t = useTranslations("myJobs");
  if (!count) return null;
  return (
    <Link
      href={`/messages?listing=${encodeURIComponent(jobId)}`}
      className="inline-flex items-center gap-1.5 text-xs font-medium text-info-ink underline-offset-4 hover:underline"
    >
      <MessageCircle className="h-3.5 w-3.5" aria-hidden />
      {t("unreadOpen", { count })}
    </Link>
  );
}
