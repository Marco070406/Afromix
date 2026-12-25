import { reportClientError } from "@/app/(frontend)/lib/report-client-error";

window.addEventListener("error", (event) => reportClientError(event.error ?? event.message));
window.addEventListener("unhandledrejection", (event) => {
  // Les échecs réseau et les annulations ne sont pas des défauts du site
  if (event.reason instanceof Error && !["AbortError", "NotAllowedError"].includes(event.reason.name)) {
    reportClientError(event.reason);
  }
});
