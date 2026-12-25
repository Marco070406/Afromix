import crypto from "crypto";
import { sendErrorAlertEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";

export type ErrorSource = "SERVER" | "CLIENT";

export interface ErrorReport {
  source: ErrorSource;
  message: string;
  stack?: string | null;
  path?: string | null;
}

const MESSAGE_MAX = 500;
const STACK_MAX = 3000;
const PATH_MAX = 200;
/** Une même erreur ne redonne pas d'e-mail avant ce délai. */
const REMIND_AFTER_MS = 24 * 60 * 60 * 1000;
const MAX_ALERTS_PER_HOUR = 5;
/** Le signalement depuis le navigateur est public : il ne doit pas pouvoir remplir la base. */
const MAX_CLIENT_ERRORS = 500;

/** Retire ce qui pourrait identifier quelqu'un ou donner un accès. */
function redact(text: string): string {
  return text
    .replace(/\b[a-z][a-z0-9+.-]*:\/\/[^\s/@]+@/gi, "[identifiants]@")
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[e-mail]")
    .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]+/g, "[jeton]")
    .replace(/([?&](?:token|code|key|password)=)[^&\s]+/gi, "$1[masqué]");
}

/** Prisma recopie la requête, donc les données saisies : garder la route et la cause, en dernière ligne. */
function withoutPrismaQuery(message: string): string {
  if (!message.includes("invocation")) return message;
  const lines = message.split("\n").map((line) => line.trim()).filter(Boolean);
  const cause = lines.at(-1) ?? message;
  return lines[0]?.startsWith("[") && lines.length > 1 ? `${lines[0]} ${cause}` : cause;
}

/** Les identifiants et les nombres varient d'une fois à l'autre pour une même erreur. */
function fingerprintOf(source: ErrorSource, message: string): string {
  const stable = message.replace(/\bc[a-z0-9]{24}\b/g, "#").replace(/\d+/g, "#");
  return crypto.createHash("sha256").update(`${source}|${stable}`).digest("hex");
}

/** Lignes d'appel seulement : l'en-tête d'une pile répète le message complet. */
function callLines(stack: string): string {
  return stack.split("\n").filter((line) => /^\s*at |@.*:\d+/.test(line)).join("\n");
}

/**
 * Boîte choisie, sinon celle qui expédie les e-mails du site. Pas les comptes administrateurs :
 * leur adresse peut être fictive, ou appartenir à quelqu'un d'autre.
 */
const alertRecipient = () => process.env.ERROR_ALERT_EMAIL || process.env.SMTP_USER;

async function alertOnce(id: string, message: string, path: string | null): Promise<void> {
  const to = alertRecipient();
  if (!to) return;
  const now = Date.now();
  const recent = await prisma.errorEvent.count({ where: { notifiedAt: { gt: new Date(now - 60 * 60 * 1000) } } });
  if (recent >= MAX_ALERTS_PER_HOUR) return;
  // Réservé en une seule requête : deux erreurs simultanées ne donnent qu'un e-mail
  const claimed = await prisma.errorEvent.updateMany({
    where: { id, OR: [{ notifiedAt: null }, { notifiedAt: { lt: new Date(now - REMIND_AFTER_MS) } }] },
    data: { notifiedAt: new Date(now) },
  });
  if (claimed.count === 0) return;
  await sendErrorAlertEmail(to, { message, path });
}

/** Enregistre une erreur et prévient par e-mail. Ne lève jamais : la surveillance ne doit rien casser. */
export async function recordError(report: ErrorReport): Promise<void> {
  try {
    const message = redact(withoutPrismaQuery(report.message)).slice(0, MESSAGE_MAX) || "Erreur sans message";
    const stack = report.stack ? redact(callLines(report.stack)).slice(0, STACK_MAX) || null : null;
    const path = report.path ? redact(report.path.split(/[?#]/)[0]).slice(0, PATH_MAX) : null;
    const fingerprint = fingerprintOf(report.source, message);

    if (report.source === "CLIENT") {
      const known = await prisma.errorEvent.count({ where: { fingerprint } });
      if (!known && (await prisma.errorEvent.count({ where: { source: "CLIENT" } })) >= MAX_CLIENT_ERRORS) return;
    }

    const saved = await prisma.errorEvent.upsert({
      where: { fingerprint },
      create: { fingerprint, source: report.source, message, stack, path },
      // Une erreur classée qui revient redevient ouverte
      update: { count: { increment: 1 }, lastSeenAt: new Date(), resolvedAt: null, stack, path },
    });
    // N'importe qui peut envoyer une erreur « navigateur » : elle s'affiche, sans e-mail
    if (report.source === "SERVER") await alertOnce(saved.id, message, path);
  } catch (error) {
    console.warn("[surveillance] erreur non enregistrée", error);
  }
}

export async function listErrors(resolved: boolean) {
  return prisma.errorEvent.findMany({
    where: { resolvedAt: resolved ? { not: null } : null },
    orderBy: { lastSeenAt: "desc" },
    take: 100,
    omit: { fingerprint: true, notifiedAt: true },
  });
}

/** Classe une erreur. Si elle revient, un nouvel e-mail part aussitôt. */
export async function resolveError(id: string): Promise<boolean> {
  const { count } = await prisma.errorEvent.updateMany({ where: { id }, data: { resolvedAt: new Date(), notifiedAt: null } });
  return count > 0;
}
