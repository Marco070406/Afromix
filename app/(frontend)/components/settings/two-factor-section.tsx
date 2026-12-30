"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { TwoFactorCodeForm } from "@/app/(frontend)/components/auth/two-factor-code-form";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Panel } from "@/app/(frontend)/components/ui/panel";
import { authApi } from "@/app/(frontend)/lib/api/auth";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

/** Changement de téléphone ou de codes de secours. Visible des administrateurs déjà vérifiés. */
export function TwoFactorSection() {
  const { tr } = useI18n();
  const { isAdmin, refresh } = useAuth();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  if (!isAdmin) return null;

  return (
    <Panel
      title={tr("Double vérification", "Two-step verification")}
      description={tr("Activée : un code de votre téléphone est demandé à chaque connexion.", "On: a code from your phone is required at each login.")}
    >
      {!isOpen ? (
        <Button variant="secondary" onClick={() => setIsOpen(true)}>{tr("Changer de téléphone ou de codes de secours", "Change phone or recovery codes")}</Button>
      ) : (
        <div className="space-y-5 animate-fade-in">
          <p className="max-w-xl text-sm text-zinc-300">
            {tr(
              "Votre téléphone et vos codes actuels ne marcheront plus. L'administration restera fermée jusqu'à la nouvelle activation, proposée juste après.",
              "Your current phone and codes will stop working. Administration stays closed until you turn it on again, which comes right after."
            )}
          </p>
          <TwoFactorCodeForm
            submitLabel={tr("Retirer et recommencer", "Remove and start again")}
            allowRecovery
            onCancel={() => setIsOpen(false)}
            onSubmit={async (code) => {
              await authApi.disableTwoFactor(code);
              await refresh();
              toast.success(tr("Ancien téléphone retiré.", "Old phone removed."));
              router.push("/admin");
            }}
          />
        </div>
      )}
    </Panel>
  );
}
