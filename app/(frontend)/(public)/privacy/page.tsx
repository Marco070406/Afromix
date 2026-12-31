"use client";

import { LegalPage } from "@/app/(frontend)/components/legal/legal-page";
import { CONTACT_EMAIL, PUBLISHER } from "@/app/(frontend)/lib/legal";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

export default function PrivacyPage() {
  const { tr } = useI18n();

  return (
    <LegalPage
      title={tr("Confidentialité", "Privacy")}
      description={tr(
        "Les données que nous utilisons, pourquoi, combien de temps, et comment garder la main dessus.",
        "The data we use, why, for how long, and how you stay in control."
      )}
      sections={[
        {
          title: tr("Qui est responsable ?", "Who is responsible?"),
          text: [
            tr(
              `Le responsable de vos données est ${PUBLISHER.name}, éditeur d'AfroMix (${PUBLISHER.address}). Contact : ${CONTACT_EMAIL}. La loi togolaise n° 2019-014 sur la protection des données à caractère personnel s'applique.`,
              `The controller of your data is ${PUBLISHER.name}, publisher of AfroMix (${PUBLISHER.address}). Contact: ${CONTACT_EMAIL}. Togolese law no. 2019-014 on personal data protection applies.`
            ),
          ],
        },
        {
          title: tr("Les données utilisées", "The data we use"),
          list: [
            tr("Votre compte : adresse e-mail, nom affiché, mot de passe (jamais enregistré en clair) et préférences.", "Your account: email address, display name, password (never stored in plain text) and preferences."),
            tr("Ce que vous ajoutez : photo, biographie, pays, mixes, images, événements, playlists et commentaires.", "What you add: photo, biography, country, mixes, images, events, playlists and comments."),
            tr("Votre activité : écoutes avec le pays d'où elles viennent, mentions « J'aime », abonnements et signalements.", "Your activity: plays with the country they come from, likes, follows and reports."),
            tr("Vos demandes de booking : nom, e-mail, téléphone si vous le donnez, date, ville, budget et message.", "Your booking requests: name, email, phone if you give it, date, city, budget and message."),
            tr("Votre adresse IP : utilisée au plus une heure pour bloquer les abus et ne pas compter deux fois une écoute. Nos hébergeurs peuvent aussi la noter dans leurs journaux techniques.", "Your IP address: used for up to one hour to block abuse and avoid counting a play twice. Our hosting providers may also record it in their technical logs."),
          ],
          text: [
            tr(
              "L'e-mail, le nom affiché et le mot de passe sont obligatoires pour créer un compte. Vous pouvez écouter les mixes sans compte.",
              "Email, display name and password are required to create an account. You can listen to mixes without an account."
            ),
          ],
        },
        {
          title: tr("Pourquoi ?", "Why?"),
          list: [
            tr("faire fonctionner votre compte et le protéger ;", "to run and protect your account;"),
            tr("publier vos contenus et vous recommander de la musique ;", "to publish your content and recommend music to you;"),
            tr("transmettre vos demandes de booking aux DJ ;", "to pass your booking requests on to DJs;"),
            tr("donner aux DJ des statistiques d'écoute ;", "to give DJs listening statistics;"),
            tr("vous envoyer les messages nécessaires et les notifications choisies dans vos réglages.", "to send you necessary messages and the notifications chosen in your settings."),
          ],
        },
        {
          title: tr("Qui peut les voir ?", "Who can see it?"),
          text: [tr("Nous ne vendons pas vos données et n'affichons pas de publicité ciblée.", "We do not sell your data and we show no targeted advertising.")],
          list: [
            tr("Tout le monde : votre nom affiché, votre photo, votre biographie, vos contenus publiés, vos commentaires et vos playlists publiques.", "Everyone: your display name, photo, biography, published content, comments and public playlists."),
            tr("Le DJ que vous contactez : votre demande de booking et vos coordonnées.", "The DJ you contact: your booking request and contact details."),
            tr("Les administrateurs d'AfroMix, pour gérer le site et les signalements.", "AfroMix administrators, to run the site and handle reports."),
            tr("Nos prestataires techniques : Vercel (site et fichiers), Neon (base de données), Upstash (mémoire temporaire) et Google (envoi des e-mails et copie chiffrée des sauvegardes).", "Our technical providers: Vercel (site and files), Neon (database), Upstash (temporary storage) and Google (sending emails and an encrypted copy of backups)."),
          ],
        },
        {
          title: tr("Données hors du Togo", "Data outside Togo"),
          text: [
            tr(
              "Nos prestataires sont des entreprises étrangères : vos données sont donc enregistrées hors du Togo. La base de données et le site fonctionnent principalement au Royaume-Uni ; certains services peuvent utiliser d'autres pays, dont les États-Unis.",
              "Our providers are foreign companies, so your data is stored outside Togo. The database and the site run mainly in the United Kingdom; some services may use other countries, including the United States."
            ),
          ],
        },
        {
          title: tr("Combien de temps ?", "For how long?"),
          list: [
            tr("Vos données restent tant que votre compte existe.", "Your data is kept as long as your account exists."),
            tr("Quand vous supprimez votre compte, votre profil, vos contenus et vos commentaires sont effacés. Les écoutes restent dans les statistiques, sans lien avec vous.", "When you delete your account, your profile, content and comments are erased. Plays remain in the statistics, with no link to you."),
            tr("Une demande de booking acceptée reste chez le DJ, qui en a besoin pour la prestation.", "An accepted booking request stays with the DJ, who needs it for the booking."),
            tr("Les sauvegardes chiffrées gardent une copie environ 14 jours. Une deuxième copie chiffrée reste 3 mois au plus dans notre boîte e-mail.", "Encrypted backups keep a copy for about 14 days. A second encrypted copy stays in our mailbox for up to 3 months."),
          ],
        },
        {
          title: tr("Cookies et appareil", "Cookies and device"),
          text: [
            tr(
              "Nous utilisons seulement des cookies nécessaires : ils vous gardent connecté 30 jours au plus et protègent la connexion des administrateurs. Votre appareil retient aussi la langue, l'affichage du menu et la position de lecture. Il n'y a ni cookie publicitaire ni outil de suivi. Vous pouvez effacer ces éléments dans votre navigateur ; vous serez alors déconnecté.",
              "We only use necessary cookies: they keep you signed in for up to 30 days and protect administrator sign-in. Your device also remembers the language, the menu display and the playback position. There are no advertising cookies or tracking tools. You can clear these in your browser; you will then be signed out."
            ),
          ],
        },
        {
          title: tr("Vos droits", "Your rights"),
          text: [
            tr("Vous pouvez demander à :", "You can ask to:"),
          ],
          list: [
            tr("savoir quelles données nous avons sur vous et en recevoir une copie ;", "know what data we hold about you and receive a copy;"),
            tr("corriger, compléter ou supprimer vos données ;", "correct, complete or delete your data;"),
            tr("vous opposer à leur utilisation pour une raison légitime.", "object to their use for a legitimate reason."),
          ],
        },
        {
          title: tr("Comment les exercer ?", "How to use them?"),
          text: [
            tr(
              `Modifiez votre profil ou supprimez votre compte dans les réglages. Pour le reste, écrivez à ${CONTACT_EMAIL} : c'est gratuit et nous répondons dans un délai d'un mois. Nous pouvons vérifier votre identité.`,
              `Edit your profile or delete your account in the settings. For anything else, write to ${CONTACT_EMAIL}: it is free and we answer within one month. We may check your identity.`
            ),
            tr(
              "Sans réponse satisfaisante, vous pouvez saisir l'Instance de protection des données à caractère personnel (IPDCP), au Togo.",
              "If you are not satisfied with the answer, you can contact Togo's data protection authority (IPDCP)."
            ),
          ],
        },
      ]}
    />
  );
}
