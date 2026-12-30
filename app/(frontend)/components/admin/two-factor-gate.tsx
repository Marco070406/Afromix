"use client";

import { TwoFactorCodeForm } from "@/app/(frontend)/components/auth/two-factor-code-form";
import { TwoFactorSetup } from "@/app/(frontend)/components/admin/two-factor-setup";
import { authApi } from "@/app/(frontend)/lib/api/auth";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

/** N'affiche l'administration qu'après la double vérification. Le serveur applique la même règle. */
export function TwoFactorGate({ children }: { children: React.ReactNode }) {
  const { tr } = useI18n();
  const { user, isAdmin, refresh } = useAuth();

  if (isAdmin) return <>{children}</>;
  if (!user?.twoFactor?.enabled) return <TwoFactorSetup onDone={refresh} />;

  return (
    <section className="space-y-6">
      <div className="max-w-xl">
        <h2 className="text-2xl font-bold text-white">{tr("Double vérification", "Two-step verification")}</h2>
        <p className="mt-2 text-muted">{tr("Saisissez le code de votre application pour ouvrir l'administration.", "Enter the code from your app to open administration.")}</p>
      </div>
      <TwoFactorCodeForm
        submitLabel={tr("Vérifier", "Verify")}
        allowRecovery
        onSubmit={async (code) => {
          await authApi.verifyTwoFactor(code);
          await refresh();
        }}
      />
    </section>
  );
}
