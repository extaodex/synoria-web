/**
 * Niveaux d'orientation SYNORIA.
 *
 * Quatre niveaux, du plus prudent au plus léger. Un niveau ne peut jamais
 * être « rétrogradé » par une réponse rassurante : la règle la plus sévère
 * déclenchée l'emporte toujours (fail-safe).
 */

export const LEVEL = Object.freeze({
  URGENCE: "urgence",
  CONSULTATION: "consultation",
  PHARMACIE: "pharmacie",
  SURVEILLANCE: "surveillance",
});

/** Sévérité croissante. Sert au plancher de sécurité et aux tests. */
export const SEVERITY = Object.freeze({
  [LEVEL.SURVEILLANCE]: 1,
  [LEVEL.PHARMACIE]: 2,
  [LEVEL.CONSULTATION]: 3,
  [LEVEL.URGENCE]: 4,
});

/** Métadonnées d'affichage par niveau. */
export const LEVEL_INFO = Object.freeze({
  [LEVEL.URGENCE]: {
    label: "Urgence",
    short: "Va aux urgences maintenant",
    delay: "Maintenant, sans attendre",
    tone: "danger",
    icon: "siren",
  },
  [LEVEL.CONSULTATION]: {
    label: "Consulter",
    short: "Consulte un professionnel de santé",
    delay: "Dans les prochains jours",
    tone: "warning",
    icon: "stethoscope",
  },
  [LEVEL.PHARMACIE]: {
    label: "Pharmacie",
    short: "Demande conseil au pharmacien",
    delay: "Aujourd'hui ou demain",
    tone: "info",
    icon: "pill",
  },
  [LEVEL.SURVEILLANCE]: {
    label: "Surveiller",
    short: "Surveille à la maison",
    delay: "Réévalue dans 48 à 72 heures",
    tone: "calm",
    icon: "home",
  },
});

/** Libellés des réponses réutilisables. */
export const A = Object.freeze({
  OUI: "oui",
  NON: "non",
  SAIS_PAS: "sais-pas",
  PARFOIS: "parfois",
});

export const LABEL = Object.freeze({
  [A.OUI]: "Oui",
  [A.NON]: "Non",
  [A.SAIS_PAS]: "Je ne sais pas",
  [A.PARFOIS]: "Parfois",
});

/** Vrai si la valeur est considérée comme une incertitude. */
export const isUnknown = (value) =>
  value === A.SAIS_PAS || value === "sais-pas" || value === "nsp";
