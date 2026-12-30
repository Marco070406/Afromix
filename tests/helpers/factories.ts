import type { Role } from "@prisma/client";
import { POST as login } from "@/app/(backend)/api/v1/auth/login/route";
import { POST as enableMfa } from "@/app/(backend)/api/v1/auth/mfa/enable/route";
import { POST as setupMfa } from "@/app/(backend)/api/v1/auth/mfa/setup/route";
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
/** Administrateur connecté, sans double vérification : il n'a encore aucun droit. */
export const createUnprotectedAdmin = (): Promise<TestAccount> => createAccount("ADMIN");

export interface TestAdmin extends TestAccount {
  secret: string;
  recoveryCodes: string[];
}

/** Administrateur qui a activé la double vérification. */
export async function createAdmin(): Promise<TestAdmin> {
  const admin = await createUnprotectedAdmin();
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
