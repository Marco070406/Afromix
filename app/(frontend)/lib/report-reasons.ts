/** Motifs de signalement (enum ReportReason de la base), en français et en anglais. */
export const REPORT_REASONS = [
  { value: "COPYRIGHT", fr: "Atteinte aux droits d'auteur", en: "Copyright infringement" },
  { value: "HATE_SPEECH", fr: "Propos haineux ou harcèlement", en: "Hate speech or harassment" },
  { value: "ADULT_CONTENT", fr: "Contenu choquant ou sexuel", en: "Shocking or sexual content" },
  { value: "MISINFORMATION", fr: "Fausses informations ou usurpation", en: "False information or impersonation" },
  { value: "SPAM", fr: "Spam ou publicité", en: "Spam or advertising" },
  { value: "OTHER", fr: "Autre raison", en: "Other reason" },
] as const;

export type ReportReasonValue = (typeof REPORT_REASONS)[number]["value"];
export type ReportTargetType = "MIX" | "USER" | "COMMENT";
