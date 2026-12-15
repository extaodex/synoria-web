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
  "Tes réponses servent à t'orienter. Quand le mode IA en ligne est actif, ton message est envoyé au service d'IA configuré pour générer la réponse (sans identifiant). Sinon, tout reste sur cet appareil. Dans tous les cas, l'orientation est calculée par des règles de sécurité.";

export const AI_NOTICE =
  "SYNORIA utilise une IA pour dialoguer, mais l'orientation est calculée par des règles fixes. L'IA ne peut pas poser de diagnostic ni donner de traitement.";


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
