"use client";

import { useState } from "react";
import Link from "next/link";
import { addMonths, format, isSameDay, isSameMonth, startOfMonth } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { LoadErrorState } from "@/components/ui/load-error-state";
import { useDateLocale } from "@/lib/hooks/useDateLocale";
import { formatListingReference } from "@/lib/listing-reference";
import { cn } from "@/lib/utils";
import { dayKey, type Appointment } from "../calendar";
import { useDeliveryCalendar } from "../hooks/useDeliveryCalendar";

/**
 * « Calendrier » on « Suivi » (delivery_calendar_spec.md §3): a month of the
 * reader's pickups and deliveries, and the chosen day's appointments under
 * it. One dot per kind on a day; the list says the rest.
 */
export function DeliveriesCalendar() {
  const t = useTranslations("deliveries.calendar");
  const locale = useDateLocale();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState(() => new Date());
  const { days, byDay, isLoading, isError, refetch } = useDeliveryCalendar(month);

  const today = new Date();
  const chosen = byDay.get(dayKey(selected)) ?? [];

  const go = (offset: number) => {
    const next = addMonths(month, offset);
    setMonth(next);
    // Keep a day of the shown month selected, so the list below follows.
    setSelected(isSameMonth(next, today) ? today : next);
  };

  if (isError) {
    return (
      <LoadErrorState variant="page" title={t("loadFailed")} onRetry={() => void refetch()} />
    );
  }

  return (
    <div className="flex flex-col gap-3" data-testid="deliveries-calendar">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold first-letter:uppercase sm:text-lg" aria-live="polite">
          {format(month, "LLLL yyyy", { locale })}
        </h2>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setMonth(startOfMonth(today));
              setSelected(today);
            }}
          >
            {t("today")}
          </Button>
          <Button variant="outline" size="icon" aria-label={t("previous")} onClick={() => go(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" aria-label={t("next")} onClick={() => go(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className={cn("rounded-lg border border-border bg-card p-1 sm:p-2", isLoading && "opacity-60")}>
        <div className="grid grid-cols-7 text-center text-xs text-muted-foreground" aria-hidden>
          {days.slice(0, 7).map((day) => (
            <div key={day.toISOString()} className="py-1 capitalize">
              {format(day, "EEEEEE", { locale })}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-px">
          {days.map((day) => {
            const events = byDay.get(dayKey(day)) ?? [];
            const pickups = events.filter((e) => e.kind === "pickup").length;
            const deliveries = events.length - pickups;
            const isSelected = isSameDay(day, selected);
            return (
              <button
                key={day.toISOString()}
                type="button"
                onClick={() => setSelected(day)}
                aria-pressed={isSelected}
                aria-label={t("dayLabel", {
                  date: format(day, "EEEE d MMMM", { locale }),
                  count: events.length,
                })}
                data-day={dayKey(day)}
                className={cn(
                  "flex min-h-12 flex-col items-center justify-center gap-1 rounded-md text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  !isSameMonth(day, month) && "text-muted-foreground/60",
                  isSelected ? "bg-primary text-primary-foreground" : "hover:bg-muted",
                  !isSelected && isSameDay(day, today) && "font-semibold text-primary"
                )}
              >
                <span>{format(day, "d")}</span>
                <span className="flex h-1.5 items-center gap-0.5" aria-hidden>
                  {pickups > 0 && (
                    <span
                      className={cn("h-1.5 w-1.5 rounded-full", isSelected ? "bg-primary-foreground" : "bg-primary")}
                    />
                  )}
                  {deliveries > 0 && (
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        isSelected ? "bg-primary-foreground/70" : "bg-success"
                      )}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden />
          {t("pickup")}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden />
          {t("delivery")}
        </span>
      </div>

      <section aria-label={t("dayHeading", { date: format(selected, "EEEE d MMMM", { locale }) })}>
        <h3 className="text-sm font-semibold first-letter:uppercase">
          {format(selected, "EEEE d MMMM", { locale })}
        </h3>
        {chosen.length === 0 ? (
          <div className="mt-2 flex flex-col items-start gap-2">
            <p className="text-sm text-muted-foreground">{t("nothing")}</p>
            <Button asChild variant="outline" size="sm">
              <Link href="/create">{t("newRequest")}</Link>
            </Button>
          </div>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {chosen.map((event) => (
              <AppointmentRow key={event.key} event={event} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function AppointmentRow({ event }: { event: Appointment }) {
  const t = useTranslations("deliveries.calendar");
  const locale = useDateLocale();
  const { run } = event;
  const route = [run.pickupTown, run.dropoffTown].filter(Boolean).join(" → ");

  return (
    <li>
      <Link
        href={`/deliveries/${run.id}`}
        className="flex items-start gap-3 rounded-lg border border-border bg-card p-3 hover:bg-muted/50"
        data-testid="calendar-appointment"
      >
        <span
          className={cn(
            "mt-1.5 h-2 w-2 shrink-0 rounded-full",
            event.kind === "pickup" ? "bg-primary" : "bg-success"
          )}
          aria-hidden
        />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">
            {t(event.kind)} · {format(event.at, "HH:mm", { locale })}
            {event.done && (
              <span className="ml-1 font-normal text-muted-foreground">({t("done")})</span>
            )}
          </span>
          <span className="block truncate text-sm">{run.title ?? t("untitled")}</span>
          <span className="block truncate text-xs text-muted-foreground">
            {[route, run.reference != null ? t("reference", { ref: formatListingReference(run.reference) }) : null]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
      </Link>
    </li>
  );
}
