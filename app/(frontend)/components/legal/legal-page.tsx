"use client";

import { Fragment } from "react";
import { LegalLinks } from "@/app/(frontend)/components/legal/legal-links";
import { PageHeader } from "@/app/(frontend)/components/ui/page-header";
import { CONTACT_EMAIL, LEGAL_UPDATED_AT } from "@/app/(frontend)/lib/legal";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

export interface LegalSection {
  title: string;
  /** Un texte par paragraphe ; l'adresse de contact y devient un lien */
  text?: string[];
  list?: string[];
}

interface LegalPageProps {
  title: string;
  description?: string;
  sections: LegalSection[];
}

function withContactLink(text: string): React.ReactNode {
  return text.split(CONTACT_EMAIL).map((part, index) => (
    <Fragment key={index}>
      {index > 0 && (
        <a href={`mailto:${CONTACT_EMAIL}`} className="break-words text-white underline decoration-line-strong underline-offset-4 hover:decoration-brand">
          {CONTACT_EMAIL}
        </a>
      )}
      {part}
    </Fragment>
  ));
}

/** Présentation commune aux conditions, à la confidentialité, aux mentions légales et aux droits d'auteur. */
export function LegalPage({ title, description, sections }: LegalPageProps) {
  const { tr, language } = useI18n();
  const updatedAt = new Date(`${LEGAL_UPDATED_AT}T00:00:00Z`).toLocaleDateString(language === "fr" ? "fr-FR" : "en-GB", {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });

  return (
    <div className="page">
      <PageHeader title={title} description={description} />
      <div className="border-b border-line">
        {sections.map((section) => (
          <section key={section.title} className="grid gap-2 border-t border-line py-7 md:grid-cols-[16rem_minmax(0,1fr)] md:gap-10">
            <h2 className="text-xl font-bold text-white">{section.title}</h2>
            <div className="max-w-[68ch] space-y-3 text-base leading-relaxed text-zinc-200">
              {section.text?.map((paragraph) => <p key={paragraph}>{withContactLink(paragraph)}</p>)}
              {section.list && (
                <ul className="list-disc space-y-1.5 pl-5 marker:text-muted">
                  {section.list.map((item) => <li key={item}>{withContactLink(item)}</li>)}
                </ul>
              )}
            </div>
          </section>
        ))}
      </div>
      <p className="mt-6 text-sm text-muted">{tr("Dernière mise à jour :", "Last updated:")} {updatedAt}</p>
      <LegalLinks className="mt-2" />
    </div>
  );
}
