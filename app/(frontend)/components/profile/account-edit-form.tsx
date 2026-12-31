"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/app/(frontend)/components/ui/button";
import { Input } from "@/app/(frontend)/components/ui/input";
import { Select } from "@/app/(frontend)/components/ui/select";
import { Textarea } from "@/app/(frontend)/components/ui/textarea";
import { authApi } from "@/app/(frontend)/lib/api/auth";
import { COUNTRY_CODES } from "@/app/(frontend)/lib/countries";
import { countryName } from "@/app/(frontend)/lib/utils";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

/** Formulaire des informations personnelles ; monté seulement pendant la modification. */
export function AccountEditForm({ onClose }: { onClose: () => void }) {
  const { language, tr } = useI18n();
  const { user, refresh } = useAuth();
  const [form, setForm] = useState({
    displayName: user?.profile?.displayName ?? "",
    country: user?.profile?.country ?? "",
    city: user?.profile?.city ?? "",
    bio: user?.profile?.bio ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState<string>();
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.displayName.trim()) {
      setNameError(tr("Indiquez un nom", "Enter a name"));
      return;
    }
    setSaving(true);
    try {
      await authApi.updateProfile({
        displayName: form.displayName.trim(),
        country: form.country || null,
        city: form.city.trim() || null,
        bio: form.bio.trim() || null,
      });
      await refresh();
      toast.success(tr("Informations enregistrées", "Information saved"));
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : tr("Impossible d'enregistrer", "Could not save"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section>
      <h2 className="text-xl font-bold text-white">{tr("Modifier mes informations", "Edit my information")}</h2>
      <form onSubmit={save} noValidate className="mt-5 max-w-2xl space-y-5 animate-fade-in">
        <Input
          label={tr("Nom affiché", "Display name")}
          value={form.displayName}
          onChange={(e) => { set({ displayName: e.target.value }); setNameError(undefined); }}
          placeholder="Kwame"
          autoFocus
          error={nameError}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Select
            label={tr("Pays", "Country")}
            value={form.country}
            onValueChange={(country) => set({ country })}
            options={[{ value: "", label: tr("Choisir un pays", "Choose a country") }, ...COUNTRY_CODES.map((code) => ({ value: code, label: countryName(code, language) }))]}
          />
          <Input label={tr("Ville", "City")} value={form.city} onChange={(e) => set({ city: e.target.value })} placeholder="Abidjan" />
        </div>
        <Textarea
          label={tr("À propos", "About")}
          rows={4}
          value={form.bio}
          onChange={(e) => set({ bio: e.target.value })}
          placeholder={tr("Fan d'amapiano et d'afrobeats, à Abidjan.", "Amapiano and Afrobeats fan, based in Abidjan.")}
        />
        <div className="flex gap-2">
          <Button type="submit" isLoading={saving}>{tr("Enregistrer", "Save")}</Button>
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>{tr("Annuler", "Cancel")}</Button>
        </div>
      </form>
    </section>
  );
}
