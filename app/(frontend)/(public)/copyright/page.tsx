"use client";

import { LegalPage } from "@/app/(frontend)/components/legal/legal-page";
import { CONTACT_EMAIL } from "@/app/(frontend)/lib/legal";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

export default function CopyrightPage() {
  const { tr } = useI18n();

  return (
    <LegalPage
      title={tr("Droits d'auteur", "Copyright")}
      description={tr(
        "Votre musique ou votre image est utilisée sur AfroMix sans votre accord ? Voici comment demander son retrait.",
        "Is your music or image used on AfroMix without your permission? Here is how to request its removal."
      )}
      sections={[
        {
          title: tr("Demander un retrait", "Request a removal"),
          text: [
            tr(`Écrivez à ${CONTACT_EMAIL}, sans avoir besoin d'un compte. Indiquez :`, `Write to ${CONTACT_EMAIL}; no account is needed. Include:`),
          ],
          list: [
            tr("votre nom, votre adresse et un moyen de vous joindre ;", "your name, address and a way to reach you;"),
            tr("l'œuvre concernée, et si vous en êtes l'auteur ou son représentant ;", "the work concerned, and whether you are its author or represent them;"),
            tr("le lien exact de la page AfroMix et, pour un mix, le moment où l'œuvre est utilisée ;", "the exact link to the AfroMix page and, for a mix, the moment where the work is used;"),
            tr("ce qui montre que vous détenez les droits ;", "what shows that you hold the rights;"),
            tr("une phrase confirmant que ces informations sont exactes.", "a sentence confirming that this information is accurate."),
          ],
        },
        {
          title: tr("Avec un compte AfroMix", "With an AfroMix account"),
          text: [
            tr(
              "Vous pouvez aussi utiliser le bouton « Signaler » du contenu et choisir « Atteinte aux droits d'auteur ».",
              "You can also use the content's \"Report\" button and choose \"Copyright infringement\"."
            ),
          ],
        },
        {
          title: tr("Ce que nous faisons", "What we do"),
          text: [
            tr(
              "Nous examinons chaque demande. Si elle est fondée, le contenu est retiré du site. Nous pouvons vous demander des précisions si une information manque.",
              "We review every request. If it is justified, the content is removed from the site. We may ask for details if something is missing."
            ),
            tr(
              "Un compte qui publie plusieurs fois des contenus sans en avoir les droits peut être suspendu.",
              "An account that repeatedly publishes content without the rights may be suspended."
            ),
          ],
        },
        {
          title: tr("Votre contenu a été retiré ?", "Was your content removed?"),
          text: [
            tr(
              `Si vous pensez que c'est une erreur, écrivez à ${CONTACT_EMAIL} avec le nom du contenu et ce qui montre que vous aviez le droit de le publier.`,
              `If you think this is a mistake, write to ${CONTACT_EMAIL} with the name of the content and what shows that you had the right to publish it.`
            ),
          ],
        },
        {
          title: tr("Conseils aux DJ", "Advice for DJs"),
          text: [
            tr(
              "Un mix contient souvent les morceaux d'autres artistes. Avant de le publier, vérifiez que vous avez les autorisations nécessaires. Au Togo, le Bureau togolais du droit d'auteur (BUTODRA) peut vous renseigner.",
              "A mix often contains other artists' tracks. Before publishing it, check that you have the necessary permissions. In Togo, the national copyright office (BUTODRA) can advise you."
            ),
          ],
        },
      ]}
    />
  );
}
