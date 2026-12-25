/** Un contenu retiré par la modération ne change de statut que par un administrateur. */
export function assertStatusChangeAllowed(current: string, next: string | undefined, isAdmin: boolean): void {
  if (isAdmin || current !== "REMOVED" || next === undefined || next === current) return;
  throw Object.assign(new Error("Ce contenu a été retiré par la modération."), { status: 403 });
}
