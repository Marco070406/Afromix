import type { Role } from "@prisma/client";
import { vi } from "vitest";
import { POST as login } from "@/app/(backend)/api/v1/auth/login/route";
import { POST as enableMfa } from "@/app/(backend)/api/v1/auth/mfa/enable/route";
import { POST as setupMfa } from "@/app/(backend)/api/v1/auth/mfa/setup/route";
import { POST as verifyMfa } from "@/app/(backend)/api/v1/auth/mfa/verify/route";
import { sendLoginCodeEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/services/auth/password";
import { TestClient } from "./client";
import { totpCode } from "./totp";

export const PASSWORD = "Motdepasse1";

let sequence = 0;
let passwordHash: Promise<string> | undefined;

export interface TestAccount {
  id: string;
  email: string;
  client: TestClient;
}

export interface TestDj extends TestAccount {
  artistId: string;
  slug: string;
}

async function createAccount(role: Role): Promise<TestDj> {
  const n = ++sequence;
  const slug = `compte-${n}`;
  passwordHash ??= hashPassword(PASSWORD);
  const user = await prisma.user.create({
    data: {
      email: `${slug}@example.test`,
      role,
      emailVerified: new Date(),
      passwordHash: await passwordHash,
      profile: { create: { displayName: `Compte ${n}` } },
      ...(role === "ARTIST" && { artistProfile: { create: { stageName: `DJ ${n}`, slug } } }),
    },
    include: { artistProfile: true },
  });
  const client = new TestClient();
  const result = await client.call(login, { body: { email: user.email, password: PASSWORD } });
  if (result.status !== 200) throw new Error(`Connexion de test impossible : ${result.status}`);
  return { id: user.id, email: user.email, client, artistId: user.artistProfile?.id ?? "", slug };
}

export const createListener = (): Promise<TestAccount> => createAccount("USER");
/** Dernier code de connexion envoyé par e-mail (envoi simulé). */
export const lastLoginCode = () => vi.mocked(sendLoginCodeEmail).mock.lastCall![1];

/** Administrateur qui n'a saisi que son mot de passe : son code e-mail est parti. */
export const createPendingAdmin = (): Promise<TestAccount> => createAccount("ADMIN");

/** Administrateur connecté avec le code reçu par e-mail. */
export async function createAdmin(): Promise<TestAccount> {
  const admin = await createPendingAdmin();
  const verified = await admin.client.call(verifyMfa, { body: { code: lastLoginCode() } });
  if (verified.status !== 200) throw new Error(`Code de test refusé : ${verified.status}`);
  return admin;
}

export interface TestAppAdmin extends TestAccount {
  secret: string;
  recoveryCodes: string[];
}

/** Administrateur qui utilise une application d'authentification. */
export async function createAppAdmin(): Promise<TestAppAdmin> {
  const admin = await createAdmin();
  const { data: setup } = await admin.client.call(setupMfa, { body: { password: PASSWORD } });
  // Code de la période précédente : le code actuel reste libre pour le test
  const enabled = await admin.client.call(enableMfa, { body: { code: totpCode(setup.secret, -1) } });
  if (enabled.status !== 200) throw new Error(`Activation de test impossible : ${enabled.status}`);
  return { ...admin, secret: setup.secret, recoveryCodes: enabled.data.recoveryCodes };
}
export const createDj = (): Promise<TestDj> => createAccount("ARTIST");

/** Mix déjà publié, pour les tests qui ne portent pas sur l'envoi. */
export async function createPublishedMix(dj: TestDj) {
  const slug = `mix-${++sequence}`;
  return prisma.mix.create({
    data: {
      artistId: dj.artistId,
      title: slug,
      slug,
      status: "PUBLISHED",
      publishedAt: new Date(),
      audioUrl: `/uploads/mixes/${slug}.mp3`,
    },
  });
}
