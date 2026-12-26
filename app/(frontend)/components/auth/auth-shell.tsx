"use client";

import Link from "next/link";
import { AfromixSymbol } from "@/app/(frontend)/components/brand/afromix-logo";

interface AuthShellProps {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  /** Lien vers l'autre page (connexion, inscription) */
  footer?: React.ReactNode;
}

/** Mise en page des pages de compte : le peigne du logo en grand d'un côté, le formulaire de l'autre. */
export function AuthShell({ title, description, children, footer }: AuthShellProps) {
  return (
    <div className="page grid min-h-[calc(100dvh-8rem)] items-center gap-12 lg:grid-cols-2">
      <div aria-hidden className="relative hidden h-full min-h-[34rem] overflow-hidden rounded-3xl bg-surface lg:block">
        <AfromixSymbol size={760} className="absolute -left-24 top-1/2 -translate-y-1/2" />
      </div>
      <div className="mx-auto w-full max-w-md">
        <Link href="/" aria-label="AfroMix" className="mb-6 inline-block lg:hidden">
          <AfromixSymbol size={52} />
        </Link>
        <h1 className="type-poster text-5xl text-white sm:text-6xl">{title}</h1>
        {description && <p className="mt-3 text-pretty text-muted">{description}</p>}
        <div className="mt-8">{children}</div>
        {footer && <div className="mt-8 border-t border-line pt-6 text-sm text-muted">{footer}</div>}
      </div>
    </div>
  );
}

/** Lien de texte des pages de compte. */
export function AuthLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="font-semibold text-white underline decoration-brand underline-offset-4 hover:text-purple-300">
      {children}
    </Link>
  );
}
