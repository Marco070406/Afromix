"use client";

import Image from "next/image";
import { useState } from "react";
import type { Notification } from "@/app/(frontend)/lib/api/notifications";
import { notificationKind } from "@/app/(frontend)/lib/notification-kind";
import { cn, stripEmoji, timeAgo } from "@/app/(frontend)/lib/utils";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

/** Image ou icône, titre et texte d'une notification : commun à la page et au menu de la cloche. */
export function NotificationSummary({ notif, compact = false }: { notif: Notification; compact?: boolean }) {
  const { tr, language } = useI18n();
  const [failed, setFailed] = useState(false);
  const { icon: Icon, label } = notificationKind(notif, tr);

  return (
    <>
      <span aria-hidden className={cn("relative flex flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-3 text-muted", compact ? "h-10 w-10" : "h-12 w-12")}>
        {notif.imageUrl && !failed
          ? <Image src={notif.imageUrl} alt="" fill sizes="48px" className="object-cover" onError={() => setFailed(true)} />
          : <Icon className="h-5 w-5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("line-clamp-2 text-sm font-semibold", !compact && "sm:text-base", notif.read ? "text-zinc-300" : "text-white")}>
          {!notif.read && <span className="sr-only">{tr("Non lue : ", "Unread: ")}</span>}
          {stripEmoji(notif.title)}
        </span>
        {notif.body && <span className={cn("mt-0.5 text-sm text-muted", compact ? "line-clamp-1" : "line-clamp-2")}>{stripEmoji(notif.body)}</span>}
        <span className="mt-1 block text-xs text-subtle">{label}, {timeAgo(notif.createdAt, language)}</span>
      </span>
      {!notif.read && <span aria-hidden className="mt-2 h-2.5 w-2.5 flex-shrink-0 rounded-full bg-brand-2" />}
    </>
  );
}
