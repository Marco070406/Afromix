"use client";

import { useState } from "react";
import { toast } from "sonner";
import { InstallAppSection } from "@/app/(frontend)/components/pwa/install-app-button";
import { DeleteAccountSection } from "@/app/(frontend)/components/settings/delete-account-section";
import { Button } from "@/app/(frontend)/components/ui/button";
import { OptionCard } from "@/app/(frontend)/components/ui/option-card";
import { PageHeader } from "@/app/(frontend)/components/ui/page-header";
import { Panel } from "@/app/(frontend)/components/ui/panel";
import { Switch } from "@/app/(frontend)/components/ui/switch";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

type AudioQuality = "HQ" | "STANDARD" | "ECO";

export default function SettingsPage() {
  const { language, setLanguage, t } = useI18n();
  const [audioQuality, setAudioQuality] = useState<AudioQuality>("HQ");
  const [notifyNewMixes, setNotifyNewMixes] = useState(true);
  const [notifyEvents, setNotifyEvents] = useState(true);
  const [notifyComments, setNotifyComments] = useState(false);

  const qualities: Array<{ id: AudioQuality; title: string; desc: string }> = [
    { id: "HQ", title: `${t("settings.audioHQ")} (${t("settings.recommended").toLowerCase()})`, desc: t("settings.audioHQDesc") },
    { id: "STANDARD", title: t("settings.audioStandard"), desc: t("settings.audioStandardDesc") },
    { id: "ECO", title: t("settings.audioEco"), desc: t("settings.audioEcoDesc") },
  ];

  return (
    <div className="page">
      <PageHeader title={t("settings.title")} description={t("settings.subtitle")} />

      <Panel title={t("settings.language")} description={t("settings.languageDesc")}>
        <div role="radiogroup" aria-label={t("settings.language")} className="grid gap-3 sm:grid-cols-2">
          <OptionCard
            name="language" value="fr" title={<span lang="fr">Français</span>} description={t("settings.langDefault")}
            checked={language === "fr"} onSelect={() => { setLanguage("fr"); toast.success(t("settings.langSwitchedFr")); }}
          />
          <OptionCard
            name="language" value="en" title={<span lang="en">English</span>} description={t("settings.langInternational")}
            checked={language === "en"} onSelect={() => { setLanguage("en"); toast.success(t("settings.langSwitchedEn")); }}
          />
        </div>
      </Panel>

      <InstallAppSection />

      <Panel title={t("settings.audioQuality")} description={t("settings.audioQualityDesc")}>
        <div role="radiogroup" aria-label={t("settings.audioQuality")} className="grid gap-3 sm:grid-cols-3">
          {qualities.map((q) => (
            <OptionCard
              key={q.id} name="audio-quality" value={q.id} title={q.title} description={q.desc}
              checked={audioQuality === q.id} onSelect={() => setAudioQuality(q.id)}
            />
          ))}
        </div>
      </Panel>

      <Panel title={t("settings.notifications")} description={t("settings.notificationsDesc")}>
        <div className="-mt-2 divide-y divide-line">
          <Switch label={t("settings.notifyMixes")} checked={notifyNewMixes} onChange={setNotifyNewMixes} />
          <Switch label={t("settings.notifyEvents")} checked={notifyEvents} onChange={setNotifyEvents} />
          <Switch label={t("settings.notifyComments")} checked={notifyComments} onChange={setNotifyComments} />
        </div>
        <Button className="mt-6" onClick={() => toast.success(t("settings.saved"))}>{t("btn.save")}</Button>
      </Panel>

      <DeleteAccountSection />
    </div>
  );
}
