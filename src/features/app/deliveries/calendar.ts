import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import type { CalendarRun } from "./api/deliveries.api";

/**
 * The pure half of the calendar (delivery_calendar_spec.md §3): which days a
 * month grid shows, and which appointments fall on each. Days are the
 * reader's own — a pickup at 23:30 in Paris is on that Paris day.
 */

export type AppointmentKind = "pickup" | "delivery";

export interface Appointment {
  key: string;
  runId: string;
  kind: AppointmentKind;
  at: Date;
  /** The step already happened: `at` is when, not when it was planned. */
  done: boolean;
  run: CalendarRun;
}

/** `yyyy-MM-dd` in the reader's timezone: the key of a day cell. */
export const dayKey = (date: Date) => format(date, "yyyy-MM-dd");

/** Whole weeks, Monday first, covering the month `month` falls in. */
export function monthGrid(month: Date): Date[] {
  const first = startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
  const last = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
  const days: Date[] = [];
  for (let day = first; day <= last; day = addDays(day, 1)) days.push(day);
  return days;
}

const DONE_AFTER_PICKUP = ["PICKED_UP", "IN_TRANSIT", "DELIVERED"];

/** Each run's pickup and delivery, grouped by day and ordered by time. */
export function appointmentsByDay(runs: CalendarRun[]): Map<string, Appointment[]> {
  const byDay = new Map<string, Appointment[]>();
  const add = (run: CalendarRun, kind: AppointmentKind, iso: string | null, done: boolean) => {
    if (!iso) return;
    const at = new Date(iso);
    if (Number.isNaN(at.getTime())) return;
    const list = byDay.get(dayKey(at)) ?? [];
    list.push({ key: `${run.id}-${kind}`, runId: run.id, kind, at, done, run });
    byDay.set(dayKey(at), list);
  };

  for (const run of runs) {
    add(run, "pickup", run.pickupAt, DONE_AFTER_PICKUP.includes(run.status));
    add(run, "delivery", run.deliveryAt, run.status === "DELIVERED");
  }
  for (const list of byDay.values()) list.sort((a, b) => a.at.getTime() - b.at.getTime());
  return byDay;
}
