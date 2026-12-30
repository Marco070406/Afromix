"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Modal } from "@/app/(frontend)/components/ui/modal";
import { mixesApi } from "@/app/(frontend)/lib/api/mixes";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

interface DeleteMixModalProps {
  mix: { id: string; title: string };
  onClose: () => void;
}

export function DeleteMixModal({ mix, onClose }: DeleteMixModalProps) {
  const { tr } = useI18n();
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () => mixesApi.delete(mix.id),
    onSuccess: () => {
      toast.success(tr("Mix supprimé", "Mix deleted"));
      // Le mix peut apparaître dans n'importe quelle liste déjà chargée
      void queryClient.invalidateQueries();
      onClose();
    },
    onError: () => toast.error(tr("Suppression impossible. Réessayez.", "Could not delete the mix. Try again.")),
  });

  return (
    <Modal
      size="sm"
      title={tr("Supprimer ce mix ?", "Delete this mix?")}
      description={tr(
        `« ${mix.title} » disparaîtra avec son audio, ses commentaires et ses statistiques. Cette action est définitive.`,
        `"${mix.title}" will be removed with its audio, comments and stats. This cannot be undone.`
      )}
      onClose={onClose}
    >
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" disabled={remove.isPending} onClick={onClose}>{tr("Annuler", "Cancel")}</Button>
        <Button variant="danger" isLoading={remove.isPending} onClick={() => remove.mutate()}>{tr("Supprimer", "Delete")}</Button>
      </div>
    </Modal>
  );
}
