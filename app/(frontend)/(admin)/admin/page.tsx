"use client";

import { useState } from "react";
import { AdminErrorsPanel } from "@/app/(frontend)/components/admin/admin-errors-panel";
import { AdminEventsPanel } from "@/app/(frontend)/components/admin/admin-events-panel";
import { AdminReportsPanel } from "@/app/(frontend)/components/admin/admin-reports-panel";
import { AdminUsersPanel } from "@/app/(frontend)/components/admin/admin-users-panel";
import { TwoFactorGate } from "@/app/(frontend)/components/admin/two-factor-gate";
import { RequireAuth } from "@/app/(frontend)/components/auth/require-auth";
import { PageHeader } from "@/app/(frontend)/components/ui/page-header";
import { Tabs } from "@/app/(frontend)/components/ui/tabs";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

type AdminTab = "reports" | "users" | "events" | "errors";

export default function AdminPage() {
  const { tr } = useI18n();
  const [tab, setTab] = useState<AdminTab>("reports");

  return (
    <RequireAuth role="ADMIN">
      <div className="page">
        <PageHeader title="Administration" />
        <TwoFactorGate>
          <Tabs
            label="Administration"
            tabs={[
              { id: "reports", label: tr("Signalements", "Reports") },
              { id: "users", label: tr("Comptes", "Accounts") },
              { id: "events", label: tr("Événements", "Events") },
              { id: "errors", label: tr("Erreurs", "Errors") },
            ]}
            active={tab}
            onChange={setTab}
            className="mb-6"
          />
          {tab === "reports" && <AdminReportsPanel />}
          {tab === "users" && <AdminUsersPanel />}
          {tab === "events" && <AdminEventsPanel />}
          {tab === "errors" && <AdminErrorsPanel />}
        </TwoFactorGate>
      </div>
    </RequireAuth>
  );
}
