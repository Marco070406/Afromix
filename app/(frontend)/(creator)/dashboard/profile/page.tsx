"use client";

import Link from "next/link";
import { RequireAuth } from "@/app/(frontend)/components/auth/require-auth";
import { DjProfileEditor } from "@/app/(frontend)/components/profile/dj-profile-editor";
import { buttonVariants } from "@/app/(frontend)/components/ui/button";
import { PageHeader } from "@/app/(frontend)/components/ui/page-header";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

export default function DjDashboardProfilePage() {
  const { tr } = useI18n();
  return (
    <RequireAuth role="ARTIST">
      <div className="page">
        <PageHeader
          title={tr("Profil DJ", "DJ profile")}
          description={tr("Ce que voient les auditeurs et les organisateurs.", "What listeners and promoters see.")}
          actions={<Link href="/dashboard" className={buttonVariants({ variant: "secondary" })}>{tr("Tableau de bord", "Dashboard")}</Link>}
        />
        <DjProfileEditor />
      </div>
    </RequireAuth>
  );
}
