import { describe, expect, it } from "vitest";
import { appointmentsByDay, dayKey, monthGrid } from "../../calendar";
import type { CalendarRun } from "../../api/deliveries.api";

/** delivery_calendar_spec.md §3 — the month grid and what falls on each day. */

const run = (over: Partial<CalendarRun> = {}): CalendarRun => ({
  id: "s1",
  status: "PENDING",
  role: "shipper",
  reference: 100042,
  title: "Canapé",
  pickupTown: "Lyon",
  dropoffTown: "Paris",
  pickupAt: new Date(2026, 11, 14, 9, 0).toISOString(),
  deliveryAt: new Date(2026, 11, 15, 18, 0).toISOString(),
  ...over,
});

describe("monthGrid", () => {
  it("covers whole weeks, Monday first", () => {
    const days = monthGrid(new Date(2026, 11, 1));
    expect(days.length % 7).toBe(0);
    expect(days[0].getDay()).toBe(1);
    expect(dayKey(days[0])).toBe("2026-11-30");
    expect(dayKey(days[days.length - 1])).toBe("2027-01-03");
  });
});

describe("appointmentsByDay", () => {
  it("puts a run's pickup and delivery on their own days", () => {
    const byDay = appointmentsByDay([run()]);
    expect(byDay.get("2026-12-14")?.map((e) => e.kind)).toEqual(["pickup"]);
    expect(byDay.get("2026-12-15")?.map((e) => e.kind)).toEqual(["delivery"]);
  });

  it("orders a day by time, across runs", () => {
    const byDay = appointmentsByDay([
      run({ id: "late", pickupAt: new Date(2026, 11, 14, 16, 0).toISOString(), deliveryAt: null }),
      run({ id: "early", pickupAt: new Date(2026, 11, 14, 8, 0).toISOString(), deliveryAt: null }),
    ]);
    expect(byDay.get("2026-12-14")?.map((e) => e.runId)).toEqual(["early", "late"]);
  });

  it("marks what already happened", () => {
    const transit = appointmentsByDay([run({ status: "IN_TRANSIT" })]);
    expect(transit.get("2026-12-14")?.[0].done).toBe(true);
    expect(transit.get("2026-12-15")?.[0].done).toBe(false);

    const delivered = appointmentsByDay([run({ status: "DELIVERED" })]);
    expect(delivered.get("2026-12-15")?.[0].done).toBe(true);
  });

  it("skips a date that is missing or unreadable", () => {
    const byDay = appointmentsByDay([run({ pickupAt: null, deliveryAt: "not a date" })]);
    expect(byDay.size).toBe(0);
  });
});
