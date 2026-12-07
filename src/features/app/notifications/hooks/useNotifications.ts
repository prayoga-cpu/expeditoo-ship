import { useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import { useTabState } from "@/features/app/common/hooks";
import {
  MessageCircle,
  TrendingUp,
  Truck,
  Star,
  CreditCard,
  AlertCircle,
  Send,
} from "lucide-react";
import type { Notification, NotificationTab, NotificationType } from "../types";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getNotifications,
  getUnreadCount,
  markAllAsRead as markAllAsReadApi,
  markAsRead as markAsReadApi,
  deleteNotification as deleteNotificationApi,
} from "../api";
import type { NotificationDto } from "@/server/dto/notifications.dto";
import { notificationLink } from "../notification-link";

// Type for query data cache
interface NotificationsQueryData {
  notifications: NotificationDto[];
  total: number;
}

/**
 * Custom hook for managing notifications
 * Real-time updates via Ably are handled by AblySubscriptions component
 */
export function useNotifications() {
  const { activeTab, setActiveTab } = useTabState<NotificationTab>("all");
  const queryClient = useQueryClient();
  const tTime = useTranslations("common.time");
  const tActions = useTranslations("notifications.actions");

  // Fetch notifications (real-time updates via Ably)
  const { data: notificationsData, isLoading, isError, refetch } = useQuery({
    queryKey: ["notifications", activeTab],
    queryFn: () =>
      getNotifications(
        20,
        0,
        activeTab === "unread" ? "unread" : "all"
      ),
    refetchOnWindowFocus: false,
    structuralSharing: true,
  });

  // Fetch unread count (real-time updates via Ably)
  const { data: unreadCountData } = useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: getUnreadCount,
    // Ably lights the bell the moment something arrives; this is the floor
    // under it, so a driver whose realtime connection dropped still sees a
    // new job's badge within the minute.
    refetchInterval: 60_000,
    refetchOnWindowFocus: false,
    structuralSharing: true,
  });

  // Note: Real-time updates are handled by AblySubscriptions component
  // which invalidates these queries when notification:new events arrive

  // Map API data to UI format
  const notifications: Notification[] = useMemo(() => {
    if (!notificationsData?.notifications) return [];

    return notificationsData.notifications
      .filter((n) => {
        // Client-side filtering for "message" tab since API doesn't support type filter yet
        if (activeTab === "message") return n.type === "message";
        return true;
      })
      .map((n) => {
        // Extract resourceId from data if available
        const data = n.data as { resourceId?: string; resourceType?: string; linkUrl?: string } | undefined;
        const resourceId = data?.resourceId;

        return {
          id: n.id,
          type: n.type as NotificationType,
          title: n.title,
          description: n.message, // Use message instead of description
          timestamp: getRelativeTime(n.createdAt, tTime),
          read: n.isRead,
          icon: getIcon(n.type),
          // The row's own link first (what services write), then the one
          // carried in `data`, then a guess from the resource. Only a path
          // inside the app is followed.
          link: notificationLink(n.linkUrl, data, getLink(n.type, resourceId)),
          action: resourceId
            ? getAction(n.type, resourceId, tActions("reply"))
            : undefined,
        };
      });
  }, [notificationsData, activeTab, tTime, tActions]);

  // Mutations
  const markAsReadMutation = useMutation({
    mutationFn: markAsReadApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: markAllAsReadApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const markAsRead = useCallback(
    (id: string) => {
      markAsReadMutation.mutate(id);
    },
    [markAsReadMutation]
  );

  const markAllAsRead = useCallback(() => {
    markAllAsReadMutation.mutate();
  }, [markAllAsReadMutation]);

  // Delete notification mutation
  const deleteMutation = useMutation({
    mutationFn: deleteNotificationApi,
    onMutate: async (id) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["notifications", activeTab] });

      // Snapshot the previous value
      const previousData = queryClient.getQueryData<NotificationsQueryData>(["notifications", activeTab]);

      // Optimistically update to the new value
      queryClient.setQueryData<NotificationsQueryData>(
        ["notifications", activeTab],
        (old) => {
          if (!old) return old;
          return {
            ...old,
            notifications: old.notifications.filter((n) => n.id !== id),
            // We can optionally decrement total, though exact count syncing happens on invalidate
            total: Math.max(0, (old.total || 0) - 1),
          };
        }
      );


      return { previousData };
    },
    onError: (err, id, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(
          ["notifications", activeTab],
          context.previousData
        );
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notifications", "unread-count"] });
    },
  });

  const deleteNotification = useCallback(
    (id: string) => {
      deleteMutation.mutate(id);
    },
    [deleteMutation]
  );

  const unreadCount = unreadCountData ?? 0;

  const unreadByType = useMemo(
    () => ({
      all: unreadCount,
      message: 0, // TODO: Implement count by type API
    }),
    [unreadCount]
  );

  return {
    notifications,
    activeTab,
    setActiveTab,
    unreadCount,
    unreadByType,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    isLoading,
    isError,
    refetch,
  };
}

// Helpers
function getIcon(type: string) {
  switch (type) {
    case "bid":
      return TrendingUp;
    case "listing":
      return AlertCircle;
    case "listing_posted":
      return Send;
    case "message":
      return MessageCircle;
    case "delivery":
    case "shipment_assigned":
    case "shipment_cancelled":
    case "shipment_withdrawn":
      return Truck;
    case "job_reopened":
      return TrendingUp;
    case "new_job":
    case "carrier_route_match":
      return Truck;
    case "review":
      return Star;
    case "payment":
      return CreditCard;
    default:
      return AlertCircle;
  }
}

function getLink(type: string, resourceId?: string | null) {
  if (!resourceId) return "/notifications";
  switch (type) {
    // There is no `/auction` route: both name a transport job.
    case "bid":
    case "listing":
      return `/listing/${resourceId}`;
    // The resource is the job the caller just posted.
    case "listing_posted":
      return `/listing/${resourceId}`;
    case "message":
      return `/messages/${resourceId}`;
    case "delivery":
    case "shipment_assigned":
    case "shipment_cancelled":
    case "shipment_withdrawn":
      return `/deliveries/${resourceId}`;
    // The resource is the job that came back, not a delivery that ended.
    case "job_reopened":
      return `/listing/${resourceId}`;
    case "review":
      return `/profile/reviews`;
    case "payment":
      return "/notifications"; // Wallet removed from project
    default:
      return "/notifications";
  }
}

function getAction(type: string, resourceId: string, replyLabel: string) {
  switch (type) {
    case "message":
      return { label: replyLabel, href: `/messages/${resourceId}` };
    default:
      return undefined;
  }
}

type TimeTranslator = (
  key: "now" | "minutesAgo" | "hoursAgo" | "daysAgo",
  values?: { count: number }
) => string;

/** « il y a 5 minutes », in the reader's language (`common.time`). */
export function getRelativeTime(dateString: string | Date, t: TimeTranslator) {
  const date = new Date(dateString);
  const diffInSeconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return t("now");
  if (diffInSeconds < 3600) {
    return t("minutesAgo", { count: Math.floor(diffInSeconds / 60) });
  }
  if (diffInSeconds < 86400) {
    return t("hoursAgo", { count: Math.floor(diffInSeconds / 3600) });
  }
  return t("daysAgo", { count: Math.floor(diffInSeconds / 86400) });
}
