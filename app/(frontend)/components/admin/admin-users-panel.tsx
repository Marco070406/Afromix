"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Avatar } from "@/app/(frontend)/components/ui/avatar";
import { Button } from "@/app/(frontend)/components/ui/button";
import { EmptyState } from "@/app/(frontend)/components/ui/empty-state";
import { ErrorState } from "@/app/(frontend)/components/ui/error-state";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { adminApi } from "@/app/(frontend)/lib/api/admin";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

export function AdminUsersPanel() {
  const { tr } = useI18n();
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => adminApi.listUsers({ page: 1 }),
  });
  const users = data?.data ?? [];

  const suspendMutation = useMutation({
    mutationFn: ({ id, suspend }: { id: string; suspend: boolean }) =>
      suspend ? adminApi.suspendUser(id, "Violation des règles") : adminApi.unsuspendUser(id),
    onSuccess: (_, { suspend }) => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      toast.success(suspend ? tr("Compte suspendu", "Account suspended") : tr("Compte réactivé", "Account reactivated"));
    },
    onError: () => toast.error(tr("Impossible de modifier ce compte", "Could not update this account")),
  });
  const roleLabel = (role: string) =>
    role === "ADMIN" ? tr("Administration", "Administrator") : role === "ARTIST" ? "DJ" : tr("Auditeur", "Listener");

  if (isLoading) return <div className="space-y-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>;
  if (isError) return <ErrorState onRetry={() => refetch()} />;
  if (users.length === 0) return <EmptyState title={tr("Aucun compte", "No accounts")} />;

  return (
    <ul className="border-b border-line">
      {users.map((user) => {
        const name = user.profile?.displayName ?? user.email;
        return (
          <li key={user.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line py-3">
            <Avatar name={name} size={44} className="h-11 w-11 text-base" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-white">{name}</p>
              <p className="truncate text-sm text-muted">{user.email}</p>
            </div>
            <span className="hidden w-32 flex-shrink-0 text-sm text-muted sm:block">
              {roleLabel(user.role)}
              {user.suspended && <span className="block text-red-400">{tr("Suspendu", "Suspended")}</span>}
            </span>
            <Button
              size="sm"
              variant={user.suspended ? "secondary" : "danger"}
              aria-label={user.suspended ? tr(`Réactiver ${name}`, `Reactivate ${name}`) : tr(`Suspendre ${name}`, `Suspend ${name}`)}
              isLoading={suspendMutation.isPending && suspendMutation.variables?.id === user.id}
              onClick={() => suspendMutation.mutate({ id: user.id, suspend: !user.suspended })}
            >
              {user.suspended ? tr("Réactiver", "Reactivate") : tr("Suspendre", "Suspend")}
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
