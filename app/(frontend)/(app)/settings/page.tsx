"use client";

import { toast } from "sonner";
import { InstallAppSection } from "@/app/(frontend)/components/pwa/install-app-button";
import { DeleteAccountSection } from "@/app/(frontend)/components/settings/delete-account-section";
import { NotificationPreferencesSection } from "@/app/(frontend)/components/settings/notification-preferences";
import { TwoFactorSection } from "@/app/(frontend)/components/settings/two-factor-section";
import { OptionCard } from "@/app/(frontend)/components/ui/option-card";
import { PageHeader } from "@/app/(frontend)/components/ui/page-header";
import { Panel } from "@/app/(frontend)/components/ui/panel";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

export default function SettingsPage() {
  const { language, setLanguage, t } = useI18n();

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

      <NotificationPreferencesSection />

      <TwoFactorSection />

      <DeleteAccountSection />
    </div>
  );
}
