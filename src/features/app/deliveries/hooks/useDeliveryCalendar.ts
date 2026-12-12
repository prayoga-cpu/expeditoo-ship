"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { endOfDay, startOfDay } from "date-fns";
import { deliveriesApi } from "../api/deliveries.api";
import { appointmentsByDay, monthGrid } from "../calendar";
import { deliveryKeys } from "./useDeliveries";

/** One month of the caller's pickups and deliveries, by day. */
export function useDeliveryCalendar(month: Date) {
  const days = useMemo(() => monthGrid(month), [month]);
  const from = startOfDay(days[0]);
  const to = endOfDay(days[days.length - 1]);

  const query = useQuery({
    queryKey: deliveryKeys.calendar(from.toISOString()),
    queryFn: () => deliveriesApi.calendar(from, to),
  });

  const byDay = useMemo(() => appointmentsByDay(query.data ?? []), [query.data]);

  return { days, byDay, isLoading: query.isLoading, isError: query.isError, refetch: query.refetch };
}
