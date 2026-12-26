"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { RequireAuth } from "@/app/(frontend)/components/auth/require-auth";
import { NotificationSummary } from "@/app/(frontend)/components/notifications/notification-summary";
import { Button } from "@/app/(frontend)/components/ui/button";
import { EmptyState } from "@/app/(frontend)/components/ui/empty-state";
import { ErrorState } from "@/app/(frontend)/components/ui/error-state";
import { PageHeader } from "@/app/(frontend)/components/ui/page-header";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { Tabs } from "@/app/(frontend)/components/ui/tabs";
import { notificationsApi, type Notification } from "@/app/(frontend)/lib/api/notifications";
import { notificationKind, type NotificationCategory } from "@/app/(frontend)/lib/notification-kind";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

type Filter = "ALL" | "UNREAD" | NotificationCategory;

interface NotificationRowProps {
  notif: Notification;
  onRead: () => void;
  onDelete: () => void;
}

function NotificationRow({ notif, onRead, onDelete }: NotificationRowProps) {
  const { tr } = useI18n();
  return (
    <li className="group flex items-start gap-2 border-t border-line py-4">
      {notif.linkUrl ? (
        <Link href={notif.linkUrl} onClick={() => !notif.read && onRead()} className="flex min-w-0 flex-1 items-start gap-4 hover:opacity-80">
          <NotificationSummary notif={notif} />
        </Link>
      ) : (
        <div className="flex min-w-0 flex-1 items-start gap-4"><NotificationSummary notif={notif} /></div>
      )}
      <div className="flex flex-shrink-0 flex-col reveal-on-hover sm:flex-row">
        {!notif.read && (
          <Button variant="ghost" size="icon" onClick={onRead} aria-label={tr("Marquer comme lue", "Mark as read")} title={tr("Marquer comme lue", "Mark as read")}>
            <Check className="h-4 w-4" />
          </Button>
        )}
        <Button variant="ghost" size="icon" onClick={onDelete} aria-label={tr("Supprimer la notification", "Delete notification")} title={tr("Supprimer", "Delete")}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </li>
  );
}

function NotificationsContent() {
  const { tr } = useI18n();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<Filter>("ALL");

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["notifications", "list"],
    queryFn: () => notificationsApi.list(1, false),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["notifications"] });

  const readMutation = useMutation({ mutationFn: (id: string) => notificationsApi.markRead(id), onSuccess: refresh });
  const readAllMutation = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      refresh();
      toast.success(tr("Tout est marqué comme lu", "Everything is marked as read"));
    },
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => notificationsApi.delete(id),
    onSuccess: () => {
      refresh();
      toast.success(tr("Notification supprimée", "Notification deleted"));
    },
  });

  const all = data?.data ?? [];
  const unread = all.filter((n) => !n.read).length;
  const visible = all.filter((n) =>
    filter === "ALL" ? true : filter === "UNREAD" ? !n.read : notificationKind(n, tr).category === filter
  );

  return (
    <div className="page">
      <PageHeader
        title="Notifications"
        actions={unread > 0 && (
          <Button variant="secondary" isLoading={readAllMutation.isPending} onClick={() => readAllMutation.mutate()}>
            {tr("Tout marquer comme lu", "Mark all as read")}
          </Button>
        )}
      />
      <Tabs
        label={tr("Filtrer les notifications", "Filter notifications")}
        tabs={[
          { id: "ALL", label: tr("Toutes", "All"), count: all.length },
          { id: "UNREAD", label: tr("Non lues", "Unread"), count: unread },
          { id: "MUSIC", label: tr("Musique", "Music") },
          { id: "SOCIAL", label: tr("Abonnés et réactions", "Followers and reactions") },
          { id: "EVENTS", label: tr("Événements", "Events") },
        ]}
        active={filter}
        onChange={setFilter}
        className="mb-6"
      />
      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : visible.length > 0 ? (
        <ul className="border-b border-line">
          {visible.map((n) => (
            <NotificationRow key={n.id} notif={n} onRead={() => readMutation.mutate(n.id)} onDelete={() => deleteMutation.mutate(n.id)} />
          ))}
        </ul>
      ) : (
        <EmptyState
          title={filter === "UNREAD" ? tr("Tout est lu", "All caught up") : tr("Rien pour l'instant", "Nothing yet")}
          description={tr("Les nouveaux mixes, les réactions et les soirées des DJ que vous suivez arrivent ici.", "New mixes, reactions and nights from the DJs you follow show up here.")}
        />
      )}
    </div>
  );
}

export default function NotificationsPage() {
  return <RequireAuth><NotificationsContent /></RequireAuth>;
}
