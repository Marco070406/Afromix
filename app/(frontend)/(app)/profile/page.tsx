"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { RequireAuth } from "@/app/(frontend)/components/auth/require-auth";
import { AccountPanel } from "@/app/(frontend)/components/profile/account-panel";
import { DjProfileEditor } from "@/app/(frontend)/components/profile/dj-profile-editor";
import { PageHeader } from "@/app/(frontend)/components/ui/page-header";
import { Skeleton } from "@/app/(frontend)/components/ui/skeleton";
import { Tabs } from "@/app/(frontend)/components/ui/tabs";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

type ProfileTab = "dj" | "account";

function ProfileContent() {
  const { isArtist } = useAuth();
  const { tr } = useI18n();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<ProfileTab>(isArtist && searchParams.get("tab") !== "account" ? "dj" : "account");

  return (
    <div className="page">
      <PageHeader title={tr("Mon profil", "My profile")} />
      {isArtist && (
        <Tabs
          label={tr("Mon profil", "My profile")}
          tabs={[
            { id: "dj", label: tr("Profil DJ", "DJ profile") },
            { id: "account", label: tr("Compte", "Account") },
          ]}
          active={tab}
          onChange={setTab}
          className="mb-8"
        />
      )}
      {isArtist && tab === "dj" ? <DjProfileEditor /> : <AccountPanel />}
    </div>
  );
}

export default function ProfilePage() {
  return (
    <RequireAuth>
      <Suspense fallback={<div className="page space-y-6"><Skeleton className="h-14 w-64" /><Skeleton className="h-40 w-full" /></div>}>
        <ProfileContent />
      </Suspense>
    </RequireAuth>
  );
}
