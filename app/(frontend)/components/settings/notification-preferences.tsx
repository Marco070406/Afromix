"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ErrorState } from "@/app/(frontend)/components/ui/error-state";
import { Panel } from "@/app/(frontend)/components/ui/panel";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { Switch } from "@/app/(frontend)/components/ui/switch";
import { notificationsApi } from "@/app/(frontend)/lib/api/notifications";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import type { NotificationPreferences } from "@/types/api";

const QUERY_KEY = ["notification-preferences"];

/** Chaque interrupteur s'enregistre aussitôt. Masqué aux visiteurs, qui ne reçoivent rien. */
export function NotificationPreferencesSection() {
  const { t, tr } = useI18n();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data, isLoading, refetch } = useQuery({
    queryKey: [...QUERY_KEY, user?.id],
    queryFn: async () => (await notificationsApi.preferences()).data,
    enabled: !!user,
  });
  const mutation = useMutation({
    mutationFn: (changes: Partial<NotificationPreferences>) => notificationsApi.updatePreferences(changes),
    onSuccess: ({ data: saved }) => {
      queryClient.setQueryData([...QUERY_KEY, user?.id], saved);
      toast.success(t("settings.saved"));
    },
    onError: () => toast.error(tr("Impossible d'enregistrer. Réessayez.", "Could not save. Try again.")),
  });

  if (!user) return null;

  // Affiche tout de suite le choix en cours d'enregistrement ; il revient en arrière en cas d'échec
  const shown = data && { ...data, ...(mutation.isPending && mutation.variables) };
  const options: ReadonlyArray<{ key: keyof NotificationPreferences; label: string }> = [
    { key: "notifyMixes", label: t("settings.notifyMixes") },
    { key: "notifyEvents", label: t("settings.notifyEvents") },
    { key: "notifyComments", label: t("settings.notifyComments") },
  ];

  return (
    <Panel title={t("settings.notifications")} description={t("settings.notificationsDesc")}>
      {shown ? (
        <div className="-mt-2 divide-y divide-line">
          {options.map(({ key, label }) => (
            <Switch key={key} label={label} checked={shown[key]} disabled={mutation.isPending} onChange={(checked) => mutation.mutate({ [key]: checked })} />
          ))}
        </div>
      ) : isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <ErrorState onRetry={() => refetch()} />
      )}
    </Panel>
  );
}
