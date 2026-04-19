import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchNotifications,
  fetchUnreadNotificationCount,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  type PaginatedNotifications,
} from "@/lib/api";

const qk = {
  list: (page: number, unreadOnly: boolean) => ["notifications", page, unreadOnly] as const,
  preview: ["notifications", "preview"] as const,
  unread: ["notifications", "unread-count"] as const,
};

export function useUnreadNotificationCount(pollMs = 60_000) {
  return useQuery({
    queryKey: qk.unread,
    queryFn: async () => {
      const res = await fetchUnreadNotificationCount();
      if (!res.ok) throw new Error("unread count failed");
      const data = (await res.json()) as { unread_count: number };
      return data.unread_count;
    },
    refetchInterval: pollMs,
    staleTime: 15_000,
    retry: 1,
  });
}

export function useNotificationPreview() {
  return useQuery({
    queryKey: qk.preview,
    queryFn: async () => {
      const res = await fetchNotifications({ page: 1, size: 6, unread_only: false });
      if (!res.ok) throw new Error("notifications preview failed");
      return (await res.json()) as PaginatedNotifications;
    },
    staleTime: 30_000,
    retry: 1,
  });
}

export function useNotificationsPage(page: number, unreadOnly: boolean) {
  return useQuery({
    queryKey: qk.list(page, unreadOnly),
    queryFn: async () => {
      const res = await fetchNotifications({ page, size: 15, unread_only: unreadOnly });
      if (!res.ok) throw new Error("notifications failed");
      return (await res.json()) as PaginatedNotifications;
    },
    placeholderData: (prev) => prev,
  });
}

export function useNotificationMutations() {
  const qc = useQueryClient();

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["notifications"] });
  };

  const markRead = useMutation({
    mutationFn: (id: number) => markNotificationRead(id),
    onSuccess: invalidate,
  });

  const markAllRead = useMutation({
    mutationFn: () => markAllNotificationsRead(),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: number) => deleteNotification(id),
    onSuccess: invalidate,
  });

  return { markRead, markAllRead, remove };
}
