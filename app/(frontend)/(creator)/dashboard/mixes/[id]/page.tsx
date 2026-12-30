"use client";

import { useParams, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { RequireAuth } from "@/app/(frontend)/components/auth/require-auth";
import { detailsFromMix } from "@/app/(frontend)/components/upload/mix-tags";
import { StepCover } from "@/app/(frontend)/components/upload/step-cover";
import { StepDetails } from "@/app/(frontend)/components/upload/step-details";
import { EmptyState } from "@/app/(frontend)/components/ui/empty-state";
import { ErrorState } from "@/app/(frontend)/components/ui/error-state";
import { PageHeader } from "@/app/(frontend)/components/ui/page-header";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { useOwnMixes } from "@/app/(frontend)/hooks/use-own-mixes";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

function EditMix() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { tr } = useI18n();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: mixes, isLoading, refetch } = useOwnMixes();
  const mix = mixes?.find((m) => m.id === id);

  if (isLoading) return <div className="page"><Skeleton className="h-96 w-full" /></div>;
  if (!mixes) return <div className="page"><ErrorState onRetry={() => refetch()} /></div>;
  if (!mix) {
    return (
      <div className="page">
        <EmptyState title={tr("Mix introuvable", "Mix not found")} action={{ label: tr("Voir mes mixes", "View my mixes"), onClick: () => router.push("/dashboard/mixes") }} />
      </div>
    );
  }

  const draft = { id: mix.id, slug: mix.slug, details: detailsFromMix(mix) };
  // Titre et pochette apparaissent dans toutes les listes déjà chargées
  const refresh = () => void queryClient.invalidateQueries();

  return (
    <div className="page">
      <PageHeader title={tr("Modifier le mix", "Edit mix")} description={mix.title} />
      <div className="max-w-[44rem] space-y-14">
        <StepDetails
          draft={draft}
          title={tr("Informations", "Details")}
          submitLabel={tr("Enregistrer", "Save")}
          onDone={() => {
            toast.success(tr("Modifications enregistrées", "Changes saved"));
            refresh();
            router.push("/dashboard/mixes");
          }}
        />
        <StepCover draft={draft} artistName={user?.artistProfile?.stageName ?? "DJ"} currentUrl={mix.coverUrl} onNext={refresh} />
      </div>
    </div>
  );
}

export default function EditMixPage() {
  return <RequireAuth role="ARTIST"><EditMix /></RequireAuth>;
}
