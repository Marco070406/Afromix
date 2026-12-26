"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Bell } from "lucide-react";
import { toast } from "sonner";
import { NotificationSummary } from "@/app/(frontend)/components/notifications/notification-summary";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { notificationsApi, type Notification } from "@/app/(frontend)/lib/api/notifications";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import { cn } from "@/app/(frontend)/lib/utils";

export function NotificationBellPopover() {
  const { tr } = useI18n();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  // Unread Count
  const { data: unreadData } = useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: () => notificationsApi.unreadCount(),
    refetchInterval: 30_000,
    staleTime: 10_000,
  });

  const unreadCount = unreadData?.data?.count ?? 0;

  // List of latest 6 notifications for the preview dropdown
  const { data: listData, isLoading } = useQuery({
    queryKey: ["notifications", "preview-list"],
    queryFn: () => notificationsApi.list(1, false),
    enabled: open,
    staleTime: 10_000,
  });

  const notifications = (listData?.data ?? []).slice(0, 6);

  // Mark all as read mutation
  const markAllMutation = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast.success(tr("Tout est marqué comme lu", "Everything is marked as read"));
    },
  });

  // Mark single as read mutation
  const markSingleMutation = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const handleItemClick = (notif: Notification) => {
    if (!notif.read) {
      markSingleMutation.mutate(notif.id);
    }
    setOpen(false);
    if (notif.linkUrl) {
      router.push(notif.linkUrl);
    } else {
      router.push("/notifications");
    }
  };

  const plural = unreadCount > 1 ? "s" : "";

  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className={cn("relative flex h-11 w-11 items-center justify-center rounded-full", open ? "bg-white/[0.1] text-white" : "text-muted hover:bg-white/[0.06] hover:text-white")}
          aria-label={unreadCount > 0
            ? tr(`Notifications, ${unreadCount} non lue${plural}`, `Notifications, ${unreadCount} unread`)
            : "Notifications"}
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span aria-hidden className="absolute right-0.5 top-0.5 flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-brand-gradient px-1 text-[11px] font-bold text-white ring-2 ring-bg">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-[70] w-[min(24rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-2xl shadow-black/60 animate-slide-down"
        >
          <div className="flex min-h-14 items-center justify-between border-b border-line pl-4 pr-2">
            <span className="font-display text-lg font-bold text-white [font-stretch:84%]">Notifications</span>
            {unreadCount > 0 && (
              <DropdownMenu.Item
                disabled={markAllMutation.isPending}
                onSelect={(e) => { e.preventDefault(); markAllMutation.mutate(); }}
                className="cursor-pointer rounded-full px-3 py-2 text-sm text-muted outline-none data-[highlighted]:bg-white/[0.06] data-[highlighted]:text-white"
              >
                {tr("Tout marquer comme lu", "Mark all as read")}
              </DropdownMenu.Item>
            )}
          </div>

          <div className="max-h-[min(24rem,60dvh)] overflow-y-auto">
            {isLoading ? (
              <div className="space-y-3 p-4">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : notifications.length > 0 ? (
              notifications.map((notif) => (
                <DropdownMenu.Item
                  key={notif.id}
                  onSelect={() => handleItemClick(notif)}
                  className="flex cursor-pointer items-start gap-3 px-4 py-3 outline-none data-[highlighted]:bg-white/[0.06]"
                >
                  <NotificationSummary notif={notif} compact />
                </DropdownMenu.Item>
              ))
            ) : (
              <p className="px-4 py-10 text-sm text-muted">{tr("Aucune notification pour le moment.", "No notifications for now.")}</p>
            )}
          </div>

          <DropdownMenu.Item asChild>
            <Link href="/notifications" className="block border-t border-line px-4 py-3.5 text-sm font-semibold text-white outline-none data-[highlighted]:bg-white/[0.06]">
              {tr("Toutes les notifications", "All notifications")}
            </Link>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
