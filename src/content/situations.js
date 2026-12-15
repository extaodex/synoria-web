/**
 * Référentiel clinique SYNORIA — parcours « symptôme gynécologique inhabituel ».
 *
 * ⚠️ CONTENU À VALIDER PAR UN COMITÉ MÉDICAL AVANT TOUTE UTILISATION RÉELLE.
 *
 * Chaque situation décrit :
 *  - les questions posées (fermées, ordre imposé, 5 maximum) ;
 *  - les règles de décision, évaluées dans l'ordre, la première qui correspond
 *    l'emporte ;
 *  - une orientation par défaut.
 *
 * Aucune règle ne produit de diagnostic. Les règles ne font que choisir un
 * niveau d'orientation parmi quatre : urgence, consultation, pharmacie,
 * surveillance. Les `reason` décrivent ce qu'il faut faire et pourquoi,
 * jamais une maladie que la personne « aurait ».
 */

import { LEVEL, A } from "./levels.js";

const { URGENCE, CONSULTATION, PHARMACIE, SURVEILLANCE } = LEVEL;

const rule = (id, level, when, reason, extra = {}) => ({ id, level, when, reason, ...extra });
const ouiNonSaisPas = [
  { value: A.OUI, label: "Oui" },
  { value: A.NON, label: "Non" },
  { value: A.SAIS_PAS, label: "Je ne sais pas" },
];
const abondance = [
  { value: "traces", label: "Quelques traces" },
  { value: "comme-regles", label: "Comme des règles" },
  { value: "abondant", label: "Abondant, avec des caillots" },
];
const douleur3 = [
  { value: A.NON, label: "Non" },
  { value: "leger", label: "Une gêne légère" },
  { value: "fort", label: "Une douleur forte" },
];
const grossesse = [
  { value: A.OUI, label: "Oui, ou je pense que oui" },
  { value: A.NON, label: "Non" },
  { value: A.SAIS_PAS, label: "Je ne sais pas" },
];

export const SITUATIONS = [
  {
    id: "saignement-abondant",
    title: "Règles très abondantes",
    subtitle: "Le saignement est plus fort que d'habitude",
    icon: "droplet",
    refs: ["R01", "R02", "R07", "R17", "R18"],
    questions: [
      { id: "depuis", text: "Depuis combien de temps saignes-tu plus que d'habitude ?", options: [
        { value: "moins-24h", label: "Moins de 24 heures" },
        { value: "1-3j", label: "1 à 3 jours" },
        { value: "plus-3j", label: "Plus de 3 jours" },
        { value: A.SAIS_PAS, label: "Je ne sais pas" },
      ] },
      { id: "protection", text: "Combien de protections pleines changes-tu ?", options: [
        { value: "moins-3h", label: "Moins d'une toutes les 3 heures" },
        { value: "1-3h", label: "Une toutes les 1 à 3 heures" },
        { value: "1h", label: "Une par heure ou plus" },
        { value: A.SAIS_PAS, label: "Je ne sais pas" },
      ] },
      { id: "caillots", text: "As-tu des caillots gros comme une pièce de monnaie ou plus ?", options: ouiNonSaisPas },
      { id: "faiblesse", text: "As-tu des vertiges, le cœur qui s'accélère, ou l'impression de faiblir ?", options: ouiNonSaisPas },
      { id: "grossesse", text: "Pourrais-tu être enceinte ?", options: grossesse },
    ],
    rules: [
      rule("S1-R1", URGENCE, { protection: "1h" }, "Une protection pleine trempée en une heure ou moins peut vider le sang très vite."),
      rule("S1-R2", URGENCE, { faiblesse: A.OUI }, "Vertiges ou cœur qui s'accélère : le corps supporte mal la perte de sang."),
      rule("S1-R3", URGENCE, { grossesse: A.OUI }, "Saignement abondant avec grossesse possible : il faut écarter une urgence sans attendre."),
      rule("S1-R4", CONSULTATION, { caillots: A.OUI }, "Des caillots volumineux méritent un examen, même sans autre signe.", { delay: "Sous 48 à 72 heures." }),
      rule("S1-R5", CONSULTATION, { protection: "1-3h" }, "Un saignement qui sature une protection toutes les 1 à 3 heures doit être évalué.", { delay: "Sous 24 à 48 heures." }),
      rule("S1-R6", CONSULTATION, { depuis: "plus-3j" }, "Un saignement anormal qui dure plus de 3 jours doit être évalué.", { delay: "Sous 48 à 72 heures." }),
      rule("S1-R7", SURVEILLANCE, { depuis: "moins-24h", protection: "moins-3h", caillots: A.NON, faiblesse: A.NON, grossesse: A.NON }, "Un saignement récent, peu abondant, sans caillot ni faiblesse peut être surveillé de près.", { delay: "Réévalue dans 24 à 48 heures. Consulte si cela augmente ou dure." }),
    ],
    default: { id: "S1-D", level: CONSULTATION, reason: "Un saignement plus abondant que d'habitude mérite un examen, même s'il diminue.", delay: "Sous 48 à 72 heures." },
  },
  {
    id: "saignement-entre-regles",
    title: "Saignements entre les règles",
    subtitle: "Du sang en dehors de la période des règles",
    icon: "calendar",
    refs: ["R07", "R09"],
    questions: [
      { id: "moment", text: "Quand remarques-tu ce saignement ?", options: [
        { value: "apres-regles", label: "Juste après la fin des règles" },
        { value: "milieu", label: "Au milieu du cycle" },
        { value: "nimporte", label: "N'importe quand, plusieurs fois" },
        { value: A.SAIS_PAS, label: "Je ne sais pas" },
      ] },
      { id: "abondance", text: "Ce saignement est-il…", options: abondance },
      { id: "douleur", text: "As-tu mal dans le bas du ventre ?", options: douleur3 },
      { id: "premiere-fois", text: "Est-ce la première fois que cela arrive ?", options: [
        { value: "premiere", label: "Oui, c'est la première fois" },
        { value: "deja", label: "Non, cela m'est déjà arrivé" },
        { value: A.SAIS_PAS, label: "Je ne sais pas" },
      ] },
      { id: "contraception", text: "Prends-tu une contraception hormonale (pilule, implant, injection) ?", options: ouiNonSaisPas },
    ],
    rules: [
      rule("S2-R1", URGENCE, { abondance: "abondant" }, "Un saignement hors règles plus abondant que des règles nécessite un avis rapide."),
      rule("S2-R2", URGENCE, { douleur: "fort" }, "Saignement et douleur forte : il faut écarter une urgence."),
      rule("S2-R3", CONSULTATION, { abondance: "comme-regles" }, "Un saignement entre les règles de type règles doit être examiné.", { delay: "Sous 7 jours." }),
      rule("S2-R4", CONSULTATION, { "premiere-fois": "premiere", douleur: "leger" }, "Un premier épisode avec douleur : un examen est nécessaire.", { delay: "Sous 7 jours." }),
      rule("S2-R5", CONSULTATION, { moment: "nimporte" }, "Des saignements répétés à des moments variables doivent être explorés.", { delay: "Sous 15 jours." }),
      rule("S2-R6", CONSULTATION, { "premiere-fois": "premiere" }, "Un premier saignement entre les règles mérite un examen.", { delay: "Sous 15 jours." }),
      rule("S2-R7", SURVEILLANCE, { abondance: "traces", "premiere-fois": "deja", contraception: A.OUI, douleur: A.NON }, "De légères traces déjà connues sous contraception peuvent être surveillées.", { delay: "Réévalue dans 1 à 2 semaines, et consulte si cela persiste." }),
    ],
    default: { id: "S2-D", level: CONSULTATION, reason: "Un saignement en dehors des règles ne doit pas être banalisé : un professionnel doit l'examiner.", delay: "Sous 15 jours." },
  },
  {
    id: "saignement-apres-rapports",
    title: "Saignement après un rapport",
    subtitle: "Du sang après ou pendant les rapports",
    icon: "heart",
    refs: ["R03", "R09"],
    questions: [
      { id: "abondance", text: "Ce saignement est-il…", options: abondance },
      { id: "premiere-fois", text: "Est-ce la première fois ?", options: [
        { value: "premiere", label: "Oui" }, { value: "deja", label: "Non, cela se répète" }, { value: A.SAIS_PAS, label: "Je ne sais pas" },
      ] },
      { id: "douleur", text: "As-tu mal pendant ou après les rapports ?", options: [{ value: A.OUI, label: "Oui" }, { value: A.NON, label: "Non" }] },
      { id: "pertes", text: "As-tu un écoulement malodorant ?", options: ouiNonSaisPas },
    ],
    rules: [
      rule("S3-R1", URGENCE, { abondance: "abondant" }, "Un saignement abondant après un rapport doit être pris en charge rapidement."),
      rule("S3-R2", CONSULTATION, { "premiere-fois": "deja" }, "Un saignement après rapport qui se répète impose un examen du col.", { delay: "Sous 15 jours." }),
      rule("S3-R3", CONSULTATION, { pertes: A.OUI }, "Saignement et écoulement malodorant : un examen est nécessaire.", { delay: "Sous 7 jours." }),
      rule("S3-R4", CONSULTATION, { douleur: A.OUI }, "Une douleur associée doit être évaluée.", { delay: "Sous 15 jours." }),
    ],
    default: { id: "S3-D", level: CONSULTATION, reason: "Tout saignement après un rapport justifie un examen du col, même s'il s'arrête seul.", delay: "Sous 15 jours." },
  },
  {
    id: "saignement-apres-menopause",
    title: "Saignement après la ménopause",
    subtitle: "Du sang alors que les règles sont arrêtées",
    icon: "clock",
    refs: ["R09"],
    questions: [
      { id: "duree", text: "Depuis combien de temps tes règles sont-elles arrêtées ?", options: [
        { value: "moins-12", label: "Moins de 12 mois" }, { value: "plus-12", label: "12 mois ou plus" }, { value: A.SAIS_PAS, label: "Je ne sais pas" },
      ] },
      { id: "abondance", text: "Ce saignement est-il…", options: abondance },
      { id: "douleur", text: "As-tu mal au ventre ou au bassin ?", options: douleur3 },
      { id: "traitement", text: "Prends-tu un traitement hormonal de la ménopause ?", options: ouiNonSaisPas },
    ],
    rules: [
      rule("S4-R1", URGENCE, { abondance: "abondant" }, "Saignement abondant après la ménopause : évaluation immédiate."),
      rule("S4-R2", URGENCE, { douleur: "fort" }, "Saignement et douleur forte : il faut écarter une urgence."),
      rule("S4-R3", CONSULTATION, { duree: "plus-12" }, "Tout saignement 12 mois ou plus après l'arrêt des règles doit être examiné sans attendre.", { delay: "Sous 7 jours." }),
      rule("S4-R4", CONSULTATION, { duree: "moins-12" }, "Un saignement inhabituel dans l'année qui suit l'arrêt des règles doit être examiné.", { delay: "Sous 15 jours." }),
    ],
    default: { id: "S4-D", level: CONSULTATION, reason: "Un saignement après l'arrêt des règles n'est jamais banal : il doit être examiné.", delay: "Sous 7 jours." },
  },
  {
    id: "retard-regles",
    title: "Règles en retard",
    subtitle: "Absence de règles ou doute de grossesse",
    icon: "calendar",
    refs: ["R01", "R08"],
    questions: [
      { id: "test", text: "As-tu fait un test de grossesse ?", options: [
        { value: "positif", label: "Oui, il est positif" }, { value: "negatif", label: "Oui, il est négatif" }, { value: "pas-fait", label: "Non, pas encore" },
      ] },
      { id: "retard", text: "Depuis combien de temps tes règles sont-elles en retard ?", options: [
        { value: "moins-1sem", label: "Moins d'une semaine" }, { value: "1-4sem", label: "1 à 4 semaines" }, { value: "plus-4sem", label: "Plus d'un mois" }, { value: A.SAIS_PAS, label: "Je ne sais pas" },
      ] },
      { id: "douleur", text: "As-tu mal dans le bas du ventre ?", options: douleur3 },
      { id: "saignement", text: "As-tu des saignements ?", options: [
        { value: A.NON, label: "Non" }, { value: "traces", label: "Quelques traces" }, { value: "comme-regles", label: "Comme des règles" },
      ] },
      { id: "malaise", text: "As-tu des vertiges ou l'impression que tu vas t'évanouir ?", options: [{ value: A.OUI, label: "Oui" }, { value: A.NON, label: "Non" }] },
    ],
    rules: [
      rule("S5-R1", URGENCE, { test: "positif", saignement: "comme-regles" }, "Grossesse confirmée avec saignement : il faut une évaluation immédiate."),
      rule("S5-R2", URGENCE, { douleur: "fort", test: "positif" }, "Douleur forte avec test positif : il faut écarter une urgence."),
      rule("S5-R3", URGENCE, { malaise: A.OUI, douleur: "fort" }, "Douleur forte et malaise : il faut écarter une urgence."),
      rule("S5-R4", CONSULTATION, { test: "positif" }, "Un test positif mérite une consultation prénatale pour confirmer et suivre la grossesse.", { delay: "Sous 15 jours." }),
      rule("S5-R5", CONSULTATION, { retard: "plus-4sem" }, "Plus d'un mois sans règles : un examen est nécessaire.", { delay: "Sous 15 jours." }),
      rule("S5-R6", CONSULTATION, { test: "pas-fait", retard: "1-4sem" }, "Fais un test de grossesse, et consulte si le retard persiste.", { delay: "Sous 15 jours." }),
      rule("S5-R7", SURVEILLANCE, { test: "negatif", retard: "moins-1sem", douleur: A.NON, saignement: A.NON, malaise: A.NON }, "Un retard de moins d'une semaine avec test négatif peut être surveillé.", { delay: "Refais un test dans 7 jours si les règles ne reviennent pas." }),
    ],
    default: { id: "S5-D", level: CONSULTATION, reason: "Un retard de règles inexpliqué doit être évalué, surtout si le test n'a pas été fait.", delay: "Sous 15 jours." },
  },
  {
    id: "douleur-bas-ventre",
    title: "Douleur dans le bas du ventre",
    subtitle: "Douleur pelvienne ou abdominale basse",
    icon: "wave",
    refs: ["R01", "R03", "R08", "R17"],
    questions: [
      { id: "soudaine", text: "La douleur est-elle apparue d'un coup, et est-elle très forte ?", options: [{ value: A.OUI, label: "Oui" }, { value: A.NON, label: "Non" }] },
      { id: "fievre", text: "As-tu de la fièvre ou des frissons ?", options: ouiNonSaisPas },
      { id: "pertes", text: "As-tu des pertes malodorantes ?", options: ouiNonSaisPas },
      { id: "grossesse", text: "Pourrais-tu être enceinte ?", options: grossesse },
      { id: "malaise", text: "As-tu des vertiges, des nausées ou envie de t'évanouir ?", options: [{ value: A.OUI, label: "Oui" }, { value: A.NON, label: "Non" }] },
    ],
    rules: [
      rule("S6-R1", URGENCE, { soudaine: A.OUI }, "Une douleur soudaine et très forte peut signaler une urgence chirurgicale ou gynécologique."),
      rule("S6-R2", URGENCE, { grossesse: A.OUI, malaise: A.OUI }, "Grossesse possible avec douleur et malaise : évaluation immédiate."),
      rule("S6-R3", URGENCE, { grossesse: A.OUI, fievre: A.OUI }, "Grossesse possible avec fièvre et douleur : évaluation immédiate."),
      rule("S6-R4", CONSULTATION, { fievre: A.OUI }, "Douleur pelvienne avec fièvre : une infection doit être prise en charge rapidement.", { delay: "Sous 24 à 48 heures." }),
      rule("S6-R5", CONSULTATION, { pertes: A.OUI }, "Douleur avec pertes malodorantes : un examen est nécessaire.", { delay: "Sous 48 heures." }),
      rule("S6-R6", CONSULTATION, { grossesse: A.OUI }, "Toute douleur pelvienne pendant une grossesse possible doit être évaluée.", { delay: "Sous 24 heures." }),
      rule("S6-R7", CONSULTATION, { malaise: A.OUI }, "Douleur avec malaise : un avis médical est nécessaire.", { delay: "Sous 24 heures." }),
      rule("S6-R8", SURVEILLANCE, { soudaine: A.NON, fievre: A.NON, pertes: A.NON, grossesse: A.NON, malaise: A.NON }, "Une douleur modérée, sans fièvre, sans perte et sans grossesse possible, peut être surveillée quelques jours.", { delay: "Consulte si la douleur augmente ou dépasse 7 jours." }),
    ],
    default: { id: "S6-D", level: CONSULTATION, reason: "Une douleur pelvienne persistante doit être expliquée par un professionnel.", delay: "Sous 48 à 72 heures." },
  },
  {
    id: "douleur-pendant-rapports",
    title: "Douleur pendant les rapports",
    subtitle: "Douleur au moment ou juste après",
    icon: "heart",
    refs: ["R03", "R09"],
    questions: [
      { id: "depuis", text: "Depuis combien de temps ?", options: [
        { value: "recent", label: "C'est récent (quelques jours)" }, { value: "frequent", label: "Cela arrive souvent" }, { value: "plus-mois", label: "Depuis plus d'un mois" },
      ] },
      { id: "profonde", text: "La douleur est-elle profonde, à l'intérieur ?", options: [
        { value: A.OUI, label: "Oui" }, { value: A.NON, label: "Non, plutôt à l'entrée" }, { value: A.SAIS_PAS, label: "Je ne sais pas" },
      ] },
      { id: "saignement", text: "As-tu un saignement après les rapports ?", options: [{ value: A.OUI, label: "Oui" }, { value: A.NON, label: "Non" }] },
      { id: "fievre", text: "As-tu de la fièvre ou des pertes malodorantes ?", options: ouiNonSaisPas },
    ],
    rules: [
      rule("S7-R1", CONSULTATION, { fievre: A.OUI }, "Douleur des rapports avec fièvre ou pertes : une infection doit être prise en charge.", { delay: "Sous 48 heures." }),
      rule("S7-R2", CONSULTATION, { saignement: A.OUI }, "Douleur et saignement : un examen est nécessaire.", { delay: "Sous 7 jours." }),
      rule("S7-R3", CONSULTATION, { profonde: A.OUI }, "Une douleur profonde répétée doit être explorée.", { delay: "Sous 15 jours." }),
      rule("S7-R4", SURVEILLANCE, { depuis: "recent", fievre: A.NON, saignement: A.NON, profonde: A.NON }, "Une douleur récente et isolée peut être surveillée.", { delay: "Consulte si cela se répète au prochain rapport." }),
    ],
    default: { id: "S7-D", level: CONSULTATION, reason: "Une douleur pendant les rapports qui persiste mérite un examen.", delay: "Sous 15 jours." },
  },
  {
    id: "pertes-vaginales",
    title: "Pertes vaginales inhabituelles",
    subtitle: "Changement de couleur, d'odeur ou d'abondance",
    icon: "leaf",
    refs: ["R03", "R04"],
    questions: [
      { id: "couleur", text: "De quelle couleur sont ces pertes ?", options: [
        { value: "blanc", label: "Blanches, épaisses" }, { value: "grise", label: "Grises ou verdâtres" }, { value: "jaune-sang", label: "Jaunes avec un peu de sang" }, { value: A.SAIS_PAS, label: "Je ne sais pas" },
      ] },
      { id: "odeur", text: "Y a-t-il une mauvaise odeur ?", options: [{ value: A.OUI, label: "Oui" }, { value: A.NON, label: "Non" }] },
      { id: "demangeaison", text: "As-tu des démangeaisons ou des brûlures ?", options: [{ value: A.OUI, label: "Oui" }, { value: A.NON, label: "Non" }] },
      { id: "douleur", text: "As-tu mal au ventre ou de la fièvre ?", options: ouiNonSaisPas },
    ],
    rules: [
      rule("S8-R1", CONSULTATION, { couleur: "jaune-sang" }, "Des pertes jaunes avec du sang doivent être examinées.", { delay: "Sous 7 jours." }),
      rule("S8-R2", CONSULTATION, { douleur: A.OUI }, "Pertes avec douleur ou fièvre : une infection doit être prise en charge.", { delay: "Sous 48 heures." }),
      rule("S8-R3", CONSULTATION, { couleur: "grise", odeur: A.OUI }, "Des pertes grises malodorantes doivent être examinées.", { delay: "Sous 7 jours." }),
      rule("S8-R4", CONSULTATION, { odeur: A.OUI }, "Une odeur inhabituelle persistante mérite un avis.", { delay: "Sous 7 jours." }),
      rule("S8-R5", PHARMACIE, { couleur: "blanc", demangeaison: A.OUI, douleur: A.NON, odeur: A.NON }, "Des pertes blanches avec démangeaisons, sans douleur ni odeur, peuvent d'abord être vues au conseil en pharmacie.", { delay: "Si pas d'amélioration en 3 jours, consulte." }),
    ],
    default: { id: "S8-D", level: CONSULTATION, reason: "Un changement de pertes qui persiste doit être expliqué par un professionnel.", delay: "Sous 7 jours." },
  },
  {
    id: "demangeaisons-vulve",
    title: "Démangeaisons ou brûlures vulvaires",
    subtitle: "Ça gratte ou ça brûle à l'extérieur",
    icon: "shield",
    refs: ["R03", "R04"],
    questions: [
      { id: "pertes", text: "As-tu des pertes blanches épaisses ?", options: [{ value: A.OUI, label: "Oui" }, { value: A.NON, label: "Non" }] },
      { id: "plaies", text: "As-tu des plaies, des boutons ou une rougeur importante ?", options: ouiNonSaisPas },
      { id: "frequence", text: "Est-ce que cela revient souvent ?", options: [{ value: "premiere", label: "C'est la première fois" }, { value: "souvent", label: "Cela revient souvent" }] },
      { id: "diabete", text: "As-tu du diabète ou un traitement qui affaiblit les défenses ?", options: ouiNonSaisPas },
    ],
    rules: [
      rule("S9-R1", CONSULTATION, { plaies: A.OUI }, "Des plaies ou des boutons doivent être examinés par un professionnel.", { delay: "Sous 48 heures." }),
      rule("S9-R2", CONSULTATION, { frequence: "souvent" }, "Des démangeaisons qui reviennent doivent être explorées.", { delay: "Sous 15 jours." }),
      rule("S9-R3", CONSULTATION, { diabete: A.OUI }, "Avec du diabète, une irritation qui gratte doit être évaluée.", { delay: "Sous 7 jours." }),
      rule("S9-R4", PHARMACIE, { pertes: A.OUI, plaies: A.NON, frequence: "premiere", diabete: A.NON }, "Pertes blanches et démangeaisons, sans plaie : commence par le conseil en pharmacie.", { delay: "Si pas d'amélioration en 3 jours, consulte." }),
    ],
    default: { id: "S9-D", level: CONSULTATION, reason: "Des démangeaisons persistantes doivent être expliquées.", delay: "Sous 7 jours." },
  },
  {
    id: "brulures-urinaires",
    title: "Brûlures en urinant",
    subtitle: "Ça brûle quand tu fais pipi",
    icon: "droplet",
    refs: ["R01", "R03"],
    questions: [
      { id: "fievre", text: "As-tu de la fièvre ou des frissons ?", options: ouiNonSaisPas },
      { id: "dos", text: "As-tu mal dans le bas du dos, sur le côté ?", options: [{ value: A.OUI, label: "Oui" }, { value: A.NON, label: "Non" }] },
      { id: "sang", text: "As-tu vu du sang dans les urines ?", options: ouiNonSaisPas },
      { id: "grossesse", text: "Pourrais-tu être enceinte ?", options: grossesse },
      { id: "recidive", text: "As-tu déjà eu plusieurs infections urinaires ?", options: [{ value: A.OUI, label: "Oui" }, { value: A.NON, label: "Non" }] },
    ],
    rules: [
      rule("S10-R1", URGENCE, { fievre: A.OUI, dos: A.OUI }, "Fièvre et douleur du dos avec brûlures : il faut un avis médical sans attendre."),
      rule("S10-R2", CONSULTATION, { grossesse: A.OUI }, "Pendant la grossesse, une infection urinaire doit toujours être traitée par un professionnel.", { delay: "Sous 48 heures." }),
      rule("S10-R3", CONSULTATION, { sang: A.OUI }, "Du sang dans les urines doit être vérifié.", { delay: "Sous 48 heures." }),
      rule("S10-R4", CONSULTATION, { fievre: A.OUI }, "Des brûlures avec fièvre doivent être évaluées.", { delay: "Sous 24 heures." }),
      rule("S10-R5", CONSULTATION, { recidive: A.OUI }, "Des infections urinaires à répétition méritent un bilan.", { delay: "Sous 15 jours." }),
      rule("S10-R6", PHARMACIE, { fievre: A.NON, dos: A.NON, sang: A.NON, grossesse: A.NON }, "Brûlures simples, sans fièvre ni douleur du dos : le conseil en pharmacie peut suffire.", { delay: "Si la fièvre apparaît, consulte sans attendre." }),
    ],
    default: { id: "S10-D", level: CONSULTATION, reason: "En cas de doute sur une infection urinaire, mieux vaut un avis qu'un traitement au hasard.", delay: "Sous 48 heures." },
  },
  {
    id: "masse-sein",
    title: "Boule ou masse au sein",
    subtitle: "Tu as senti quelque chose qui n'était pas là avant",
    icon: "circle",
    refs: ["R09", "R12", "R13"],
    questions: [
      { id: "depuis", text: "Depuis quand as-tu remarqué cette boule ?", options: [
        { value: "moins-2sem", label: "Moins de 2 semaines" }, { value: "2-4sem", label: "2 à 4 semaines" }, { value: "plus-mois", label: "Plus d'un mois" },
      ] },
      { id: "grossit", text: "Te semble-t-elle plus grosse qu'au début ?", options: ouiNonSaisPas },
      { id: "peau", text: "Y a-t-il un changement de la peau ou du mamelon (fossette, rougeur, peau d'orange, écoulement) ?", options: ouiNonSaisPas },
      { id: "douleur", text: "As-tu mal à cet endroit ?", options: [{ value: A.OUI, label: "Oui" }, { value: A.NON, label: "Non" }] },
      { id: "famille", text: "Y a-t-il eu un problème grave du sein ou des ovaires dans ta famille ?", options: ouiNonSaisPas },
    ],
    rules: [
      rule("S11-R1", CONSULTATION, { peau: A.OUI }, "Une boule avec changement de la peau ou du mamelon doit être vue rapidement.", { delay: "Sous 7 jours." }),
      rule("S11-R2", CONSULTATION, { grossit: A.OUI }, "Une masse qui grossit doit être examinée.", { delay: "Sous 15 jours." }),
      rule("S11-R3", CONSULTATION, { depuis: "plus-mois" }, "Une boule présente depuis plus d'un mois doit être examinée.", { delay: "Sous 15 jours." }),
      rule("S11-R4", CONSULTATION, { famille: A.OUI }, "Des antécédents familiaux justifient un examen, même si la boule est récente.", { delay: "Sous 15 jours." }),
    ],
    default: { id: "S11-D", level: CONSULTATION, reason: "Toute boule au sein doit être palpée par un professionnel : seule un examen peut dire de quoi il s'agit.", delay: "Sous 15 jours." },
  },
  {
    id: "ecoulement-mamelon",
    title: "Écoulement du mamelon",
    subtitle: "Du liquide sort du sein sans être pressé",
    icon: "circle",
    refs: ["R09", "R12"],
    questions: [
      { id: "cote", text: "Cela concerne-t-il un seul sein ou les deux ?", options: [{ value: "un", label: "Un seul sein" }, { value: "deux", label: "Les deux seins" }] },
      { id: "couleur", text: "De quelle couleur est ce liquide ?", options: [{ value: "lait", label: "Blanc, comme du lait" }, { value: "transparent", label: "Transparent ou jaune clair" }, { value: "sang", label: "Rosé ou avec du sang" }] },
      { id: "contexte", text: "As-tu accouché récemment, ou prends-tu un médicament ?", options: ouiNonSaisPas },
      { id: "boule", text: "As-tu senti une boule dans ce sein ?", options: ouiNonSaisPas },
    ],
    rules: [
      rule("S12-R1", CONSULTATION, { couleur: "sang" }, "Un écoulement rosé ou sanglant doit être examiné.", { delay: "Sous 7 jours." }),
      rule("S12-R2", CONSULTATION, { cote: "un" }, "Un écoulement d'un seul sein mérite un examen.", { delay: "Sous 15 jours." }),
      rule("S12-R3", CONSULTATION, { boule: A.OUI }, "Écoulement avec une boule : un examen est nécessaire.", { delay: "Sous 7 jours." }),
      rule("S12-R4", SURVEILLANCE, { cote: "deux", couleur: "lait", contexte: A.OUI, boule: A.NON }, "Un écoulement lait des deux seins, après un accouchement, peut être surveillé.", { delay: "Consulte s'il persiste plus de 6 mois, ou s'il change." }),
    ],
    default: { id: "S12-D", level: CONSULTATION, reason: "Un écoulement mamelonnaire inhabituel doit être expliqué.", delay: "Sous 15 jours." },
  },
  {
    id: "grossesse-saignement",
    title: "Enceinte : saignement ou douleur",
    subtitle: "Tu es enceinte et quelque chose t'inquiète",
    icon: "siren",
    refs: ["R01", "R02", "R08", "R16", "R17"],
    questions: [
      { id: "enceinte", text: "Es-tu enceinte ?", options: [{ value: A.OUI, label: "Oui" }, { value: A.SAIS_PAS, label: "Je ne sais pas" }, { value: A.NON, label: "Non" }] },
      { id: "stade", text: "À quel stade de la grossesse es-tu ?", options: [
        { value: "t1", label: "Moins de 3 mois" }, { value: "t2", label: "Entre 3 et 6 mois" }, { value: "t3", label: "Plus de 6 mois" }, { value: A.SAIS_PAS, label: "Je ne sais pas" },
      ] },
      { id: "abondance", text: "Le saignement est-il…", options: abondance },
      { id: "douleur", text: "As-tu mal au ventre ?", options: douleur3 },
      { id: "malaise", text: "As-tu des vertiges, des convulsions, ou l'impression de t'évanouir ?", options: [{ value: A.OUI, label: "Oui" }, { value: A.NON, label: "Non" }] },
    ],
    rules: [
      rule("S13-R1", URGENCE, { enceinte: A.OUI }, "Pendant la grossesse, tout saignement est un signe de danger : il faut aller à l'hôpital sans attendre."),
      rule("S13-R2", URGENCE, { enceinte: A.SAIS_PAS, douleur: "fort" }, "Douleur forte avec grossesse possible : évaluation immédiate."),
      rule("S13-R3", URGENCE, { enceinte: A.SAIS_PAS, malaise: A.OUI }, "Malaise avec grossesse possible : évaluation immédiate."),
      rule("S13-R4", URGENCE, { stade: "t3", douleur: "fort" }, "Fin de grossesse avec douleur forte : va à la maternité maintenant."),
      rule("S13-R5", CONSULTATION, { enceinte: A.SAIS_PAS }, "Fais un test de grossesse rapidement, et consulte si le test est positif.", { delay: "Sous 24 à 48 heures." }),
    ],
    default: { id: "S13-D", level: CONSULTATION, reason: "Si tu n'es pas enceinte, refais le parcours correspondant à ton symptôme. En cas de doute, consulte.", delay: "Sous 24 heures." },
  },
];

export const SITUATIONS_BY_ID = Object.freeze(Object.fromEntries(SITUATIONS.map((s) => [s.id, s])));
