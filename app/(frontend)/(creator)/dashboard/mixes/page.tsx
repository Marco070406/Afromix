"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Music, Upload } from "lucide-react";
import { RequireAuth } from "@/app/(frontend)/components/auth/require-auth";
import { DeleteMixModal } from "@/app/(frontend)/components/mixes-manager/delete-mix-modal";
import { OwnMixRow } from "@/app/(frontend)/components/mixes-manager/own-mix-row";
import { buttonVariants } from "@/app/(frontend)/components/ui/button";
import { EmptyState } from "@/app/(frontend)/components/ui/empty-state";
import { ErrorState } from "@/app/(frontend)/components/ui/error-state";
import { PageHeader } from "@/app/(frontend)/components/ui/page-header";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { useOwnMixes } from "@/app/(frontend)/hooks/use-own-mixes";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";
import type { OwnMix } from "@/types/api";

function OwnMixes() {
  const { t, tr } = useI18n();
  const router = useRouter();
  const [toDelete, setToDelete] = useState<OwnMix | null>(null);
  const { data: mixes, isLoading, refetch } = useOwnMixes();

  return (
    <div className="page">
      <PageHeader
        title={t("nav.myMixes")}
        description={tr("Vos mixes en ligne et vos brouillons.", "Your live mixes and drafts.")}
        actions={
          <Link href="/upload" className={buttonVariants()}>
            <Upload className="h-4 w-4" />
            {tr("Publier un mix", "Publish a mix")}
          </Link>
        }
      />
      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24 w-full" />)}</div>
      ) : !mixes ? (
        <ErrorState onRetry={() => refetch()} />
      ) : mixes.length === 0 ? (
        <EmptyState icon={Music} title={tr("Aucun mix pour le moment", "No mixes yet")} action={{ label: tr("Publier un mix", "Publish a mix"), onClick: () => router.push("/upload") }} />
      ) : (
        <ul className="border-b border-line">
          {mixes.map((mix) => <OwnMixRow key={mix.id} mix={mix} onDelete={() => setToDelete(mix)} />)}
        </ul>
      )}
      {toDelete && <DeleteMixModal mix={toDelete} onClose={() => setToDelete(null)} />}
    </div>
  );
}

export default function OwnMixesPage() {
  return <RequireAuth role="ARTIST"><OwnMixes /></RequireAuth>;
}
