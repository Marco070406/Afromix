"use client";

import { useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/app/(frontend)/components/ui/button";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

interface RecoveryCodesProps {
  codes: string[];
  onDone: () => void;
}

/** Codes de secours, affichés une seule fois juste après l'activation. */
export function RecoveryCodes({ codes, onDone }: RecoveryCodesProps) {
  const { tr } = useI18n();
  const [saved, setSaved] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      toast.success(tr("Codes copiés", "Codes copied"));
    } catch {
      toast.error(tr("Copie impossible : notez les codes à la main.", "Could not copy: write the codes down."));
    }
  };

  return (
    <section className="max-w-xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">{tr("Gardez vos codes de secours", "Save your recovery codes")}</h2>
        <p className="mt-2 text-pretty text-muted">
          {tr(
            "La double vérification est activée. Si vous perdez votre téléphone, un de ces codes remplace celui de l'application. Chacun sert une seule fois, et ils ne seront plus affichés.",
            "Two-step verification is on. If you lose your phone, one of these codes replaces the app code. Each works once, and they will not be shown again."
          )}
        </p>
      </div>
      <ul className="grid gap-x-8 gap-y-2 rounded-2xl bg-surface p-5 font-mono text-sm text-white sm:grid-cols-2">
        {codes.map((code) => <li key={code}>{code}</li>)}
      </ul>
      <Button variant="secondary" onClick={copy}>
        <Copy className="h-4 w-4" />
        {tr("Copier les codes", "Copy codes")}
      </Button>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-zinc-200">
        <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} className="h-5 w-5 accent-brand" />
        {tr("J'ai enregistré ces codes hors de mon téléphone", "I saved these codes somewhere other than my phone")}
      </label>
      <Button onClick={onDone} disabled={!saved}>{tr("Ouvrir l'administration", "Open administration")}</Button>
    </section>
  );
}
