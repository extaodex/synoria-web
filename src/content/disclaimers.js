/**
 * Textes de prudence affichés dans l'interface.
 * Toute formulation doit rester : orientation, pas diagnostic.
 */

export const MEDICAL_DISCLAIMER =
  "SYNORIA aide à choisir une orientation. Elle ne pose pas de diagnostic, ne donne pas de traitement et ne remplace pas un professionnel de santé.";

export const VALIDATION_NOTICE =
  "Contenu à valider par un comité médical avant toute utilisation réelle.";

export const EMERGENCY_NOTICE =
  "Si tu as un signe de danger (saignement très abondant, malaise, convulsions, difficulté à respirer, douleur soudaine très forte, saignement pendant la grossesse), va aux urgences ou au centre de santé le plus proche maintenant.";

export const PRIVACY_NOTICE =
  "Tes réponses servent uniquement à t'orienter sur cet appareil. Aucune donnée de santé n'est envoyée par l'assistante.";

/** Numéros à confirmer localement avant diffusion large. */
export const EMERGENCY_NUMBERS = [
  { label: "SAMU (Togo)", number: "8200", note: "Numéro public rapporté ; à reconfirmer avec les autorités sanitaires." },
  { label: "Pompiers (Togo)", number: "118", note: "Numéro public rapporté ; à reconfirmer localement." },
  { label: "Police secours (Togo)", number: "117", note: "Numéro public rapporté ; à reconfirmer localement." },
  { label: "Aide à l'enfance (Togo)", number: "1011", note: "Numéro public rapporté ; à reconfirmer localement." },
];

export const WHEN_TO_GO_NOW = [
  "saignement très abondant ou qui ne s'arrête pas",
  "malaise, perte de connaissance, grande faiblesse",
  "douleur très forte et soudaine dans le bas du ventre",
  "saignement pendant la grossesse",
  "fièvre avec douleur forte dans le bas du ventre",
  "convulsions ou difficulté à respirer",
];
