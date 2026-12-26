"use client";

import { useEffect } from "react";
import { ErrorState } from "@/app/(frontend)/components/ui/error-state";
import { reportClientError } from "@/app/(frontend)/lib/report-client-error";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { tr } = useI18n();
  useEffect(() => {
    if (process.env.NODE_ENV === "development") console.error(error);
    // Avec un digest, l'erreur vient du serveur, qui l'a déjà enregistrée
    if (!error.digest) reportClientError(error);
  }, [error]);

  return (
    <div className="page">
      <ErrorState
        title={tr("Une erreur est survenue", "Something went wrong")}
        message={tr("La page n'a pas pu s'afficher. Réessayez ; si cela continue, revenez dans quelques minutes.", "The page could not be displayed. Try again; if it keeps happening, come back in a few minutes.")}
        onRetry={reset}
      />
    </div>
  );
}
