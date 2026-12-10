"use client";

import Link from "next/link";
import { Mail } from "lucide-react";
import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useUnreadMessages } from "@/features/app/messages/hooks";
import { CONVERSATION_FILTERS, DEFAULT_CONVERSATION_FILTER } from "@/lib/conversation-filter";
import { cn } from "@/lib/utils";

interface MessagesMenuProps {
  /** The shell's own inbox: `/messages`, `/driver/messages`, `/admin/support`. */
  href: string;
  /** Whether that inbox reads `?filter=` (the support inbox does not). */
  withFilters?: boolean;
  className?: string;
}

/**
 * The envelope beside the bell (portal row U2): unread messages at a glance,
 * and a menu that opens the inbox on one of its filters — the same « types »
 * the chips on the Messages page hold in the URL.
 *
 * From `md` only. On a phone the bottom bar already carries Messages with its
 * count, and the header there has no room for a ninth target.
 */
export function MessagesMenu({ href, withFilters = true, className }: MessagesMenuProps) {
  const t = useTranslations("messages.menu");
  const tTabs = useTranslations("messages.tabs");
  const { unreadCount } = useUnreadMessages();

  const badge = unreadCount > 0 && (
    <Badge
      className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center p-0 text-xs"
      aria-label={t("unread", { count: unreadCount })}
    >
      {unreadCount > 9 ? "9+" : unreadCount}
    </Badge>
  );
  const shell = cn("relative hidden items-center justify-center md:inline-flex", className);

  if (!withFilters) {
    return (
      <Button asChild variant="ghost" className={shell}>
        <Link href={href} aria-label={t("label")}>
          <Mail className="h-6 w-6" />
          {badge}
        </Link>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className={shell} aria-label={t("label")}>
          <Mail className="h-6 w-6" />
          {badge}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="min-w-56">
        {CONVERSATION_FILTERS.map((filter) => (
          <DropdownMenuItem key={filter} asChild>
            <Link
              href={filter === DEFAULT_CONVERSATION_FILTER ? href : `${href}?filter=${filter}`}
            >
              {filter === DEFAULT_CONVERSATION_FILTER ? t("all") : tTabs(filter)}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
