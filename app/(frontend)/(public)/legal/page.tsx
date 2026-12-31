"use client";

import { LegalPage } from "@/app/(frontend)/components/legal/legal-page";
import { CONTACT_EMAIL, PUBLISHER } from "@/app/(frontend)/lib/legal";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

export default function LegalNoticePage() {
  const { tr } = useI18n();

  return (
    <LegalPage
      title={tr("Mentions légales", "Legal notice")}
      sections={[
        {
          title: tr("Éditeur du site", "Publisher"),
          list: [
            tr(`Éditeur : ${PUBLISHER.name}, à titre personnel`, `Publisher: ${PUBLISHER.name}, as an individual`),
            tr(`Responsable de la publication : ${PUBLISHER.name}`, `Publication director: ${PUBLISHER.name}`),
            tr(`Adresse : ${PUBLISHER.address}`, `Address: ${PUBLISHER.address}`),
          ],
        },
        {
          title: "Contact",
          text: [tr(`Écrivez-nous à ${CONTACT_EMAIL}.`, `Write to us at ${CONTACT_EMAIL}.`)],
        },
        {
          title: tr("Hébergement", "Hosting"),
          text: [
            tr(
              "Le site et ses fichiers sont hébergés par Vercel Inc., une entreprise américaine (vercel.com).",
              "The site and its files are hosted by Vercel Inc., a US company (vercel.com)."
            ),
          ],
        },
        {
          title: tr("Contenus", "Content"),
          text: [
            tr(
              "Les mixes, images, événements et commentaires sont publiés par les utilisateurs, sous leur responsabilité. Le nom et le logo AfroMix appartiennent à l'éditeur du site.",
              "Mixes, images, events and comments are published by users, under their own responsibility. The AfroMix name and logo belong to the publisher."
            ),
            tr(
              `Pour signaler un contenu illégal, utilisez le bouton « Signaler » ou écrivez à ${CONTACT_EMAIL}.`,
              `To report illegal content, use the "Report" button or write to ${CONTACT_EMAIL}.`
            ),
          ],
        },
      ]}
    />
  );
}
