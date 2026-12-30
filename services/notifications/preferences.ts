import { prisma } from "@/lib/prisma";
import type { NotificationPreferences } from "@/types/api";

const select = { notifyMixes: true, notifyEvents: true, notifyComments: true } as const;

export function getPreferences(userId: string): Promise<NotificationPreferences | null> {
  return prisma.user.findUnique({ where: { id: userId }, select });
}

export function updatePreferences(userId: string, changes: Partial<NotificationPreferences>): Promise<NotificationPreferences> {
  return prisma.user.update({ where: { id: userId }, data: changes, select });
}
