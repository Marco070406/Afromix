import { Bell, Calendar, Disc3, Headphones, Heart, MessageCircle, UserPlus, type LucideIcon } from "lucide-react";
import type { Notification } from "@/app/(frontend)/lib/api/notifications";
import type { Translate } from "@/app/(frontend)/providers/i18n-provider";

export type NotificationCategory = "MUSIC" | "SOCIAL" | "EVENTS";

interface NotificationKind {
  icon: LucideIcon;
  label: string;
  category: NotificationCategory;
}

/** Icône, libellé et famille d'une notification. */
export function notificationKind(notif: Notification, tr: Translate): NotificationKind {
  switch (notif.type) {
    case "NEW_MIX": return { icon: Disc3, label: tr("Nouveau mix", "New mix"), category: "MUSIC" };
    case "NEW_TRACK": return { icon: Headphones, label: tr("Nouveau morceau", "New track"), category: "MUSIC" };
    case "NEW_FOLLOWER": return { icon: UserPlus, label: tr("Nouvel abonné", "New follower"), category: "SOCIAL" };
    case "NEW_LIKE": return { icon: Heart, label: tr("J'aime", "Like"), category: "SOCIAL" };
    case "NEW_COMMENT": return { icon: MessageCircle, label: tr("Commentaire", "Comment"), category: "SOCIAL" };
  }
  // Les événements n'ont pas de type à eux : le titre les distingue des messages du site
  if (/événement|event/i.test(notif.title)) return { icon: Calendar, label: tr("Événement", "Event"), category: "EVENTS" };
  return { icon: Bell, label: "AfroMix", category: "EVENTS" };
}
