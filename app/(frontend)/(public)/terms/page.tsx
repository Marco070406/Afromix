"use client";

import { LegalPage, type LegalSection } from "@/app/(frontend)/components/legal/legal-page";
import { CONTACT_EMAIL } from "@/app/(frontend)/lib/legal";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

export default function TermsPage() {
  const { tr } = useI18n();

  const sections: LegalSection[] = [
    {
      title: tr("Le service", "The service"),
      text: [
        tr(
          "AfroMix permet d'écouter des mixes de DJs, de découvrir des artistes et des événements, et de contacter des DJs pour des prestations.",
          "AfroMix lets you listen to DJ mixes, discover artists and events, and contact DJs for bookings."
        ),
      ],
    },
    {
      title: tr("Votre compte", "Your account"),
      text: [
        tr(
          "Vous êtes responsable de votre compte et de la confidentialité de votre mot de passe. Les informations fournies doivent être exactes.",
          "You are responsible for your account and for keeping your password confidential. The information you provide must be accurate."
        ),
      ],
    },
    {
      title: tr("Contenus publiés", "Published content"),
      text: [
        tr(
          "En publiant un mix, une image ou un événement, vous confirmez détenir les droits nécessaires. Les contenus restent les vôtres ; vous autorisez AfroMix à les héberger et à les diffuser sur la plateforme.",
          "By publishing a mix, an image or an event, you confirm that you hold the necessary rights. Your content remains yours; you allow AfroMix to host and stream it on the platform."
        ),
      ],
    },
    {
      title: tr("Règles de conduite", "Code of conduct"),
      text: [
        tr(
          "Les contenus illégaux, haineux ou portant atteinte aux droits d'autrui sont interdits. AfroMix peut les retirer et suspendre les comptes concernés. La page « Droits d'auteur » explique comment demander un retrait.",
          "Illegal or hateful content, and content that infringes the rights of others, is prohibited. AfroMix may remove it and suspend the accounts involved. The \"Copyright\" page explains how to request a removal."
        ),
      ],
    },
    {
      title: tr("Réservations", "Bookings"),
      text: [
        tr(
          "AfroMix met en relation les organisateurs et les DJs. Les accords, tarifs et paiements se décident directement entre eux.",
          "AfroMix connects organisers and DJs. Agreements, rates and payments are settled directly between them."
        ),
      ],
    },
    {
      title: tr("Données personnelles", "Personal data"),
      text: [
        tr(
          "Nous utilisons votre adresse e-mail, votre profil et vos écoutes pour faire fonctionner le service et personnaliser vos recommandations. Vous pouvez modifier votre profil et supprimer votre compte à tout moment. La page « Confidentialité » donne tous les détails.",
          "We use your email address, profile and listening activity to run the service and personalise your recommendations. You can edit your profile and delete your account at any time. The \"Privacy\" page gives all the details."
        ),
      ],
    },
    {
      title: tr("Droit applicable et contact", "Governing law and contact"),
      text: [
        tr(
          `Ces conditions suivent le droit togolais. Pour toute question ou réclamation, écrivez d'abord à ${CONTACT_EMAIL}.`,
          `These terms follow the laws of Togo. For any question or complaint, please write to ${CONTACT_EMAIL} first.`
        ),
      ],
    },
  ];

  return <LegalPage title={tr("Conditions générales", "Terms of service")} sections={sections} />;
}
