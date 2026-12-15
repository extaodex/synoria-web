/**
 * Références documentaires SYNORIA.
 *
 * Miroir machine de RECHERCHES.txt. Un test vérifie que :
 *  - chaque référence existe dans RECHERCHES.txt ;
 *  - la version utilisée date de 2024 ou après (`latest` >= 2024-01-01) ;
 *  - chaque situation du référentiel cite au moins une référence connue.
 *
 * ⚠️ Une référence documente un seuil ou un principe. Elle ne vaut pas
 * validation clinique des règles : celle-ci reste à faire par un médecin.
 */

/** @typedef {{id:string, org:string, title:string, published:string,
 *             updated?:string, url:string, scope:string}} Reference */

/** @type {Reference[]} */
export const REFERENCES = [
  { id: "R01", org: "OMS", title: "WHO recommendations on maternal health: guidelines approved by the WHO Guidelines Review Committee, 2nd ed.", published: "2025-03-21", url: "https://www.who.int/publications/i/item/9789240080591", scope: "Signes de danger de la grossesse, hémorragie du post-partum, pré-éclampsie, infections pendant la grossesse." },
  { id: "R02", org: "OMS / FIGO / ICM", title: "Consolidated guidelines for the prevention, diagnosis and treatment of postpartum haemorrhage.", published: "2025-09-25", url: "https://iris.who.int/server/api/core/bitstreams/88bf11a5-93b6-4d6b-bdaa-856b46c8ed3c/content", scope: "Définition opérationnelle de l'HPP, seuils de perte sanguine, vigilance des deux premières heures." },
  { id: "R03", org: "OMS", title: "WHO consolidated operational handbook on sexually transmitted infections.", published: "2026-02-10", url: "https://iris.who.int/server/api/core/bitstreams/25ba8bf6-284d-4908-b688-497f0083e9bd/content", scope: "Prise en charge syndromique : écoulements vaginaux, douleur abdominale basse, dysurie, ulcérations." },
  { id: "R04", org: "OMS", title: "Updated recommendations for the treatment of Neisseria gonorrhoeae, Chlamydia trachomatis and Treponema pallidum (syphilis), and new recommendations on syphilis testing and partner services.", published: "2024-01-01", url: "https://iris.who.int/bitstream/handle/10665/378213/9789240090767-eng.pdf", scope: "Traitement des infections génitales le jour de la visite ; justifie l'orientation vers le centre de santé." },
  { id: "R05", org: "IARC / GLOBOCAN", title: "Togo — Cancer fact sheet, 2024 estimates, version 1.0.", published: "2026-09-30", url: "https://gco.iarc.who.int/media/globocan/factsheets/populations/768-togo-fact-sheet.pdf", scope: "Incidence et mortalité 2024 au Togo : sein, col de l'utérus, ovaire." },
  { id: "R06", org: "IARC / GLOBOCAN", title: "Western Africa — Cancer fact sheet, 2024 estimates, version 1.0.", published: "2026-09-30", url: "https://gco.iarc.who.int/media/globocan/factsheets/populations/914-western-africa-fact-sheet.pdf", scope: "Incidence et mortalité 2024 en Afrique de l'Ouest." },
  { id: "R07", org: "NICE", title: "Heavy menstrual bleeding: assessment and management (NG88).", published: "2018-03-14", updated: "2026-07-07", url: "https://www.nice.org.uk/guidance/ng88", scope: "Évaluation d'un saignement menstruel abondant : retentissement clinique, masse pelvienne, critères de référence." },
  { id: "R08", org: "NICE", title: "Ectopic pregnancy and miscarriage: diagnosis and initial management (NG126).", published: "2019-04-17", updated: "2026-06-17", url: "https://www.nice.org.uk/guidance/ng126", scope: "Douleur avec test de grossesse positif, saignement du début de grossesse, grossesse de localisation inconnue." },
  { id: "R09", org: "NICE", title: "Suspected cancer: recognition and referral (NG12).", published: "2015-06-23", updated: "2026-04-15", url: "https://www.nice.org.uk/guidance/ng12", scope: "Critères de référence : saignement post-ménopausique, intermenstruel, post-coïtal ; masse mammaire ; écoulement mamelonnaire." },
  { id: "R10", org: "OMS", title: "WHO guideline for screening and treatment of cervical pre-cancer lesions for cervical cancer prevention: use of human papillomavirus (HPV) DNA genotyping.", published: "2026-05-08", url: "https://www.who.int/publications/i/item/9789240121744", scope: "Test HPV comme dépistage primaire, auto-prélèvement, âges et intervalles." },
  { id: "R11", org: "OMS", title: "Cervical Cancer 2025 Toolkit.", published: "2025-11-15", url: "https://cdn.who.int/media/docs/default-source/cervical-cancer/cervical-cancer-2025-toolkit.pdf", scope: "Cibles 90-70-90, messages de prévention, élimination du cancer du col." },
  { id: "R12", org: "OMS", title: "Patient navigation for early detection, diagnosis and treatment of breast cancer: technical brief.", published: "2024-10-11", url: "https://www.who.int/publications/i/item/9789240100954", scope: "Parcours du symptôme mammaire, délai cible de diagnostic complet de 60 jours." },
  { id: "R13", org: "OMS AFRO", title: "Evaluation and workup for suspected breast cancer using a primary health care approach.", published: "2026-09-21", url: "https://afro.who.int/publications/evaluation-and-workup-suspected-breast-cancer-using-primary-health-care-approach", scope: "Évaluation clinique du sein en soins primaires, signes suspects, navigation et référence." },
  { id: "R14", org: "Ministère de l'Accès aux Soins (Togo)", title: "Programme WEZOU.", published: "2024-12-24", url: "https://accesauxsoins.gouv.tg/projet/wezou", scope: "Prise en charge subventionnée de la grossesse et de l'accouchement, modalités d'enrôlement." },
  { id: "R15", org: "Ministère de l'Accès aux Soins (Togo)", title: "Assurance Maladie Universelle au Togo : un pas historique vers la couverture santé pour tous dès 2024.", published: "2024-10-28", url: "https://accesauxsoins.gouv.tg/assurance-maladie-universelle-au-togo-un-pas-historique-vers-la-couverture-sante-pour-tous-des-2024", scope: "Niveaux de recours (USP, hôpital de district, CHR, CHU) et AMU." },
  { id: "R16", org: "OMS", title: "Toolkit for adaptation of the WHO recommendations for a positive pregnancy and postnatal experience.", published: "2025-05-09", url: "https://www.who.int/publications/i/item/9789240105164", scope: "Contenu des consultations prénatales et postnatales, signes de danger à transmettre aux familles." },
  { id: "R17", org: "OMS", title: "Operational definitions of major direct obstetric complications and ICD-11 codes.", published: "2025-02-19", url: "https://emonc.org/assets/tools/en/operational-definitions-of-major-direct-obstetric-complications-and-icd11.pdf", scope: "Définitions opérationnelles : HPP, pré-éclampsie sévère, éclampsie, rupture utérine." },
  { id: "R18", org: "NICE", title: "Intrapartum care (NG235).", published: "2023-09-29", updated: "2026-06-09", url: "https://www.nice.org.uk/guidance/ng235", scope: "Surveillance du post-partum immédiat, alerte sur le saignement." },
  { id: "R19", org: "Actulome (presse)", title: "Numéros d'urgence au Togo : police, pompiers, 1011 et 1014.", published: "2026-11-10", url: "https://actulome.com/numeros-durgence-togo-intervention-rapide", scope: "Numéros d'urgence affichés. Source secondaire : à reconfirmer auprès des autorités." },
];

export const REFERENCES_BY_ID = Object.freeze(Object.fromEntries(REFERENCES.map((r) => [r.id, r])));
export const referenceDate = (ref) => ref.updated || ref.published;
export const MIN_REFERENCE_DATE = "2024-01-01";
export const isRecentEnough = (ref) => referenceDate(ref) >= MIN_REFERENCE_DATE;
