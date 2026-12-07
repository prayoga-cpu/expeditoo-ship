"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { ApiError } from "@/lib/fetcher";
import { useAuth } from "@/lib/auth-context";
import {
  driverShipmentsApi,
  type DriverStatusMove,
} from "../api/shipments.api";

/** One page is plenty: a driver's live workload is a handful of runs. */
const LIST_LIMIT = 50;

/**
 * Every shipment the driver is a party to. The API scopes the list to the
 * caller, so no role parameter is needed (or accepted).
 */
export function useDriverShipments() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["driver-shipments"],
    queryFn: () => driverShipmentsApi.list({ limit: LIST_LIMIT }),
  });

  return {
    shipments: data?.items ?? [],
    total: data?.total ?? 0,
    isLoading,
    isError,
    error: error as Error | null,
    refetch,
  };
}

export function useDriverShipmentDetail(id: string) {
  const {
    data: shipment,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["driver-shipment", id],
    queryFn: () => driverShipmentsApi.get(id),
    enabled: !!id,
  });

  return { shipment, isLoading, isError, error: error as Error | null, refetch };
}

/** Maps the service's error codes to something a driver can act on. */
function useActionErrorMessage() {
  const t = useTranslations("driver.actions.errors");

  return (error: unknown) => {
    const code = error instanceof ApiError ? error.code : "";
    switch (code) {
      case "INVALID_STATUS_TRANSITION":
        return t("staleStatus");
      case "FORBIDDEN":
        return t("forbidden");
      case "SHIPMENT_NOT_FOUND":
        return t("notFound");
      case "PICKUP_PHOTO_REQUIRED":
        return t("pickupPhotoRequired");
      case "DELIVERY_PHOTO_REQUIRED":
        return t("deliveryPhotoRequired");
      case "DRIVER_NOT_IN_FLEET":
        return t("notInFleet");
      case "WITHDRAW_AFTER_PICKUP":
        return t("withdrawAfterPickup");
      case "FORBIDDEN_DRIVER_CANNOT_WITHDRAW":
        return t("driverCannotWithdraw");
      case "CANCEL_REQUIRES_SUPPORT":
        return t("requiresSupport");
      default:
        // Never the server's own sentence: it is English, or a bare code.
        return t("generic");
    }
  };
}

/**
 * The refusal, with the one thing the driver can do about it as the toast's
 * button (no_dead_ends_spec.md §6): support when the goods are already
 * moving, a fresh read when the run moved under them.
 */
function useActionError(shipmentId: string) {
  const messageFor = useActionErrorMessage();
  const queryClient = useQueryClient();
  const router = useRouter();
  const t = useTranslations("driver.actions.errors");

  return (error: unknown) => {
    const code = error instanceof ApiError ? error.code : "";
    const needsSupport = ["WITHDRAW_AFTER_PICKUP", "CANCEL_REQUIRES_SUPPORT"].includes(code);
    const stale = code === "INVALID_STATUS_TRANSITION";
    toast.error(messageFor(error), {
      action: needsSupport
        ? { label: t("contactSupport"), onClick: () => router.push("/driver/help") }
        : stale
          ? { label: t("refresh"), onClick: () => invalidateShipment(queryClient, shipmentId) }
          : undefined,
    });
  };
}

/**
 * A run is read through four screens - the driver's own, the tracking page the
 * carrier and the client share, « Mes trajets » and the home dashboard - and
 * the controls are mounted on two of them, so a move has to refresh all four or
 * the one the driver is not looking at keeps showing the old status.
 */
function invalidateShipment(queryClient: QueryClient, shipmentId: string) {
  queryClient.invalidateQueries({ queryKey: ["driver-shipment", shipmentId] });
  queryClient.invalidateQueries({ queryKey: ["driver-shipments"] });
  queryClient.invalidateQueries({ queryKey: ["deliveries"] });
  queryClient.invalidateQueries({ queryKey: ["carrier"] });
  queryClient.invalidateQueries({ queryKey: ["dashboard"] });
}

/**
 * Claim a PENDING run for oneself, the PENDING → ASSIGNED step that otherwise
 * has no caller. Most carriers in this market drive their own jobs, so the
 * driver nominated is always the viewer; the service still checks that they
 * belong to the winning carrier's fleet.
 */
export function useAssignSelfToShipment(shipmentId: string) {
  const queryClient = useQueryClient();
  const t = useTranslations("driver.actions");
  const report = useActionError(shipmentId);
  const { user } = useAuth();
  const viewerId = user?.id ?? null;

  const mutation = useMutation({
    mutationFn: () => {
      if (!viewerId) {
        throw new ApiError("NO_SESSION", "Not signed in", 401);
      }
      return driverShipmentsApi.assign(shipmentId, viewerId);
    },
    onSuccess: () => {
      toast.success(t("jobStarted"));
      invalidateShipment(queryClient, shipmentId);
    },
    onError: report,
  });

  return { ...mutation, canAssign: viewerId !== null };
}

/** Advance the run along the legal path enforced by the shipment service. */
export function useUpdateShipmentStatus(shipmentId: string) {
  const queryClient = useQueryClient();
  const t = useTranslations("driver.actions");
  const report = useActionError(shipmentId);

  return useMutation({
    mutationFn: (input: { status: DriverStatusMove; note?: string }) =>
      driverShipmentsApi.updateStatus(shipmentId, input.status, input.note),
    onSuccess: () => {
      toast.success(t("statusUpdated"));
      invalidateShipment(queryClient, shipmentId);
    },
    onError: report,
  });
}

/**
 * Hand the job back to the board.
 *
 * Deliberately not called "cancel" anywhere the driver can see. What happens is
 * that this transporter comes off the job and the client's delivery goes back
 * out to other drivers — telling a driver they are cancelling a client's
 * transport makes them hesitate over a button they should press early, while
 * the job can still be re-sold.
 */
export function useWithdrawFromJob(shipmentId: string) {
  const queryClient = useQueryClient();
  const t = useTranslations("driver.actions");
  const report = useActionError(shipmentId);

  return useMutation({
    mutationFn: (input: { category: string; reason?: string }) =>
      driverShipmentsApi.withdraw(shipmentId, input),
    onSuccess: () => {
      toast.success(t("withdraw.success"));
      invalidateShipment(queryClient, shipmentId);
      queryClient.invalidateQueries({ queryKey: ["listings"] });
    },
    onError: report,
  });
}
