/**
 * Service point seeding (11 MAD base locations).
 *
 * Intentionally does NOT create users/intervention types so the first signup
 * still becomes superadmin via /api/auth/bootstrap.
 */

import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { eq } from 'drizzle-orm';
import * as schema from './schema';
const BRANCHES = [
  {
    id: 'branch_abitibi',
    name: 'Succursale Abitibi',
    slug: 'abitibi',
    territory: 'Val-d’Or, Rouyn, La Sarre, Amos',
    timezone: 'America/Montreal',
  },
  {
    id: 'branch_baiejames',
    name: 'Succursale Baie-James',
    slug: 'baie-james',
    territory: 'Matagami, Route de la Baie-James',
    timezone: 'America/Montreal',
  },
];

const SERVICE_POINTS = [
  {
    id: 'sp_louvicourt',
    name: 'MAD Louvicourt',
    address: "365 Rte 117, Val-d'Or, QC J9P 7C4",
    lat: 48.071634,
    lng: -77.382723,
    details: 'Pipeline (Ultramar)',
    branchSlug: 'abitibi',
  },
  {
    id: 'sp_launay',
    name: 'MAD Launay',
    address: '815 Rue des Pionniers, Launay, QC J0Y 1W0',
    lat: 48.6446786,
    lng: -78.5349935,
    details: 'Épicerie Dépanneur Rémi',
    branchSlug: 'abitibi',
  },
  {
    id: 'sp_riviere_heva',
    name: 'MAD Rivière-Héva',
    address: '675 Rte St Paul N, Rivière-Héva, QC J0Y 2H0',
    lat: 48.238785,
    lng: -78.222029,
    details: 'Shell',
    branchSlug: 'abitibi',
  },
  {
    id: 'sp_cadillac',
    name: 'MAD Cadillac',
    address: '9594 Av. Larivière, Rouyn-Noranda, QC J0Y 1C0',
    lat: 48.2272274,
    lng: -78.3819,
    details: 'Petro-Canada',
    branchSlug: 'abitibi',
  },
  {
    id: 'sp_rouyn',
    name: 'MAD Rouyn',
    address: '630 Boul Rideau, Rouyn-Noranda, QC J9X 7G1',
    lat: 48.2426,
    lng: -79.0219,
    details: 'Petro-Canada Gas Station & Petro-Pass Truck Stop',
    branchSlug: 'abitibi',
  },
  {
    id: 'sp_matagami',
    name: 'MAD Matagami/Baie-James km 0',
    address: '3125 Bd Industriel, Matagami, QC J0Y 2A0',
    lat: 49.7554,
    lng: -77.6589,
    details: 'Petro-Pass Relais Routiers (24h)',
    branchSlug: 'baie-james',
  },
  {
    id: 'sp_km381',
    name: 'MAD Baie-James Km 381',
    address: '381 James Bay Rd, Eeyou Istchee Baie-James, QC J0Y 3B0',
    lat: 51.3833,
    lng: -76.6667,
    details: 'Relais routier Km 381 (24h)',
    branchSlug: 'baie-james',
  },
  {
    id: 'sp_inuit_airport',
    name: 'MAD Baie-James Inuit Airport',
    address: 'KM590 Rte Billy-Diamond, Radisson, QC J0Y 2X0',
    lat: 53.6261817,
    lng: -77.6947245,
    details: 'Grand River Airport / Aéroport de La Grande-Rivière',
    branchSlug: 'baie-james',
  },
  {
    id: 'sp_la_verendrye',
    name: 'MAD La Vérendrye',
    address: 'Rte 117, Le Domaine, QC J0W 1E0',
    lat: 47.041429,
    lng: -76.534383,
    details: 'Aire de service Le Domaine Sepaq',
    branchSlug: 'abitibi',
  },
  {
    id: 'sp_grand_remous',
    name: 'MAD Grand-Remous',
    address: '1159 Trans-Canada Hwy, Grand-Remous, QC J9E 3A9',
    lat: 46.4756,
    lng: -75.8751,
    details: 'Relais 117 (Shell)',
    branchSlug: 'abitibi',
  },
  {
    id: 'sp_notre_dame_nord',
    name: 'MAD Notre-Dame-du-Nord',
    address: '86 Rue Ontario, Notre-Dame-du-Nord, QC J0Z 3B0',
    lat: 47.5937245,
    lng: -79.496446,
    details: 'Petro-Canada',
    branchSlug: 'abitibi',
  },
];

const PAGE_METADATA = [
  {
    id: 'meta_dashboard',
    route: '/dashboard',
    title: 'Tableau de bord | MAD Services CRM',
    description: 'Vue d’ensemble en temps réel des opérations MAD Services.',
  },
  {
    id: 'meta_dispatcher',
    route: '/dispatcher',
    title: 'Console Dispatch | MAD Services CRM',
    description: 'Centralise les incidents, assignations et communications avec les équipes terrain.',
  },
  {
    id: 'meta_tech',
    route: '/tech',
    title: 'Interface Tech | MAD Services CRM',
    description: 'Interface mobile pour capturer les preuves et clôturer les interventions.',
  },
  {
    id: 'meta_scheduler',
    route: '/scheduler',
    title: 'Calendrier des équipes | MAD Services CRM',
    description: 'Planification des quarts par succursale avec suivi des disponibilités.',
  },
  {
    id: 'meta_map',
    route: '/map',
    title: 'Carte temps réel | MAD Services CRM',
    description: 'Suivi géospatial des techniciens en service et des incidents actifs.',
  },
  {
    id: 'meta_super_admin',
    route: '/super-admin',
    title: 'Console Super Admin | MAD Services CRM',
    description: 'Administration centrale des comptes, succursales et paramètres.',
  },
  {
    id: 'meta_login',
    route: '/login',
    title: 'Connexion | MAD Services CRM',
    description: 'Authentifiez-vous pour accéder aux outils MAD Services.',
  },
  {
    id: 'meta_signup',
    route: '/signup',
    title: 'Créer un compte | MAD Services CRM',
    description: 'Inscrivez-vous pour rejoindre la plateforme et collaborer sur les incidents.',
  },
  {
    id: 'meta_test_capture',
    route: '/test-capture',
    title: 'Outils test média | MAD Services CRM',
    description: 'Zone de test pour la capture photo, vidéo et audio.',
  },
];

const client = createClient({
  url: process.env.DATABASE_URL || 'file:.data/mad_crm.db',
});

const db = drizzle(client, { schema });

async function seed() {
  console.info('🌱 Seeding database (reference data only)...');

  const branchIdBySlug: Record<string, string> = {};

  for (const branchData of BRANCHES) {
    const existing = await db
      .select({ id: schema.branch.id })
      .from(schema.branch)
      .where(eq(schema.branch.slug, branchData.slug))
      .limit(1);

    if (existing.length > 0) {
      branchIdBySlug[branchData.slug] = existing[0].id;
      await db
        .update(schema.branch)
        .set({
          name: branchData.name,
          territory: branchData.territory,
          timezone: branchData.timezone,
        })
        .where(eq(schema.branch.id, existing[0].id));
    } else {
      await db.insert(schema.branch).values(branchData);
      branchIdBySlug[branchData.slug] = branchData.id;
    }
  }
  console.info('✅ Branches ensured/updated');

  await db.delete(schema.servicePoint);

  for (const point of SERVICE_POINTS) {
    const branchId = branchIdBySlug[point.branchSlug];
    await db.insert(schema.servicePoint).values({
      id: point.id,
      name: point.name,
      address: point.address,
      lat: point.lat,
      lng: point.lng,
      branchId,
      geofenceRadiusMeters: 250,
      active: true,
    });
  }
  console.info('✅ Service points reset (11 entrées)');

  await db.delete(schema.pageMetadata);
  for (const meta of PAGE_METADATA) {
    await db.insert(schema.pageMetadata).values({
      id: meta.id,
      route: meta.route,
      title: meta.title,
      description: meta.description,
    });
  }
  console.info('✅ Page metadata seeded');

  // Seed problem catalog if empty
  const existingProblems = await db.select().from(schema.problemCatalog).limit(1);
  if (existingProblems.length === 0) {
    const problems = [
      {
        id: 'bris-1',
        priorite: 1,
        type_bris: 'pneu_eclate_crevaison',
        description: "Perte d’air ou éclatement de pneu sous charge",
        repair: 'Remplacement du pneu (et chambre si applicable) puis équilibrage',
        temps_h: 1.0,
        bom: ['pneu', 'chambre_a_air', 'valve', 'petits_cintrages_ou_colliers'],
      },
      {
        id: 'bris-2',
        priorite: 2,
        type_bris: 'fuite_air_freins',
        description: 'Perte de pression dans le circuit de freins à air',
        repair: 'Localiser la fuite, remplacer tuyau ou raccord, test de pression',
        temps_h: 2.0,
        bom: ['tuyau_air_comprime', 'raccord_pneumatique', 'joints_etancheite'],
      },
      {
        id: 'bris-3',
        priorite: 3,
        type_bris: 'batterie_dechargee',
        description: 'Moteur ne démarre pas, batterie faible ou morte',
        repair: 'Démarrage avec booster ou remplacement de la batterie, nettoyage des cosses',
        temps_h: 1.0,
        bom: ['batterie', 'cosses_de_batterie', 'cable_de_masse', 'graisse_protectrice_bornes'],
      },
      {
        id: 'bris-4',
        priorite: 4,
        type_bris: 'fuite_liquide_refroidissement',
        description: 'Surchauffe moteur causée par fuite de coolant',
        repair: 'Remplacer durite ou radiateur, remplir et purger le circuit',
        temps_h: 3.0,
        bom: ['durite_refroidissement', 'colliers_de_serrage', 'radiateur_moteur', 'liquide_refroidissement_antigel'],
      },
      {
        id: 'bris-5',
        priorite: 5,
        type_bris: 'panne_seche_carburant',
        description: 'Réservoir vide, moteur désamorcé',
        repair: 'Ravitaillement en diesel et réamorçage du circuit',
        temps_h: 1.0,
        bom: ['diesel', 'additif_antigel_diesel_hiver'],
      },
      {
        id: 'bris-6',
        priorite: 6,
        type_bris: 'alternateur_defectueux',
        description: 'Système de charge inopérant, batterie ne se recharge plus',
        repair: 'Remplacement de l’alternateur et de la courroie si nécessaire',
        temps_h: 2.0,
        bom: ['alternateur', 'courroie_accessoires', 'connecteurs_electriques'],
      },
      {
        id: 'bris-7',
        priorite: 7,
        type_bris: 'demarreur_defectueux',
        description: 'Moteur ne tourne pas malgré une batterie correcte',
        repair: 'Remplacement du démarreur et vérification du relais/cablage',
        temps_h: 2.0,
        bom: ['demarreur', 'relais_demarreur', 'cables_alimentation_demarreur'],
      },
      {
        id: 'bris-8',
        priorite: 8,
        type_bris: 'courroie_accessoires_cassee',
        description: 'Perte de charge et/ou de refroidissement due à une courroie rompue',
        repair: 'Pose d’une courroie neuve et contrôle du tendeur',
        temps_h: 1.0,
        bom: ['courroie_accessoires', 'galet_tendeur', 'poulie_renvoi_si_necessaire'],
      },
      {
        id: 'bris-9',
        priorite: 9,
        type_bris: 'pompe_a_eau_defaillante',
        description: 'Mauvaise circulation du liquide de refroidissement, surchauffe',
        repair: 'Remplacement de la pompe à eau, joints et remplissage/purge',
        temps_h: 5.0,
        bom: ['pompe_a_eau', 'joint_pompe_a_eau', 'liquide_refroidissement', 'courroie_entraînement_pompe'],
      },
      {
        id: 'bris-10',
        priorite: 10,
        type_bris: 'frein_bloque',
        description: 'Chambre de frein ou étrier grippé, roue qui chauffe',
        repair: 'Libérer le frein, remplacer chambre ou étrier, ajustement',
        temps_h: 2.0,
        bom: ['chambre_de_frein', 'etrier_de_frein', 'flexible_de_frein', 'graisse_freins'],
      },
      {
        id: 'bris-11',
        priorite: 11,
        type_bris: 'embrayage_use_ou_casse',
        description: 'Patinage important ou perte complète de transmission',
        repair: 'Remplacement complet du kit d’embrayage, dépose boîte',
        temps_h: 12.0,
        bom: ['kit_embrayage_disque_mecanisme_butee', 'volant_moteur_ou_rectification', 'huile_boite_vitesses'],
      },
      {
        id: 'bris-12',
        priorite: 12,
        type_bris: 'filtre_carburant_bouche',
        description: 'Moteur étouffe, manque de carburant, risque de calage',
        repair: 'Remplacement du filtre à carburant et purge/amorçage',
        temps_h: 1.0,
        bom: ['filtre_carburant', 'joints_filtre', 'diesel_pour_remplissage_filtre'],
      },
      {
        id: 'bris-13',
        priorite: 13,
        type_bris: 'lame_ressort_cassee',
        description: 'Camion penche, bruits métalliques à la suspension',
        repair: 'Remplacement de la lame cassée ou du paquet complet',
        temps_h: 4.0,
        bom: ['lame_ressort_ou_paquet_ressorts', 'boulons_en_u', 'silentblocs_ressort'],
      },
      {
        id: 'bris-14',
        priorite: 14,
        type_bris: 'coussin_air_suspension_eclate',
        description: 'Suspension pneumatique affaissée, véhicule qui penche',
        repair: 'Remplacement du coussin d’air et vérification des raccords',
        temps_h: 2.0,
        bom: ['coussin_air_suspension', 'raccords_air_comprime', 'colliers_fixation'],
      },
      {
        id: 'bris-15',
        priorite: 15,
        type_bris: 'roulement_roue_defectueux',
        description: 'Grondement et surchauffe du moyeu, risque de blocage',
        repair: 'Remplacement des roulements et du joint de moyeu',
        temps_h: 4.0,
        bom: ['roulement_interieur', 'roulement_exterieur', 'joint_spi_moyeu', 'graisse_haute_temperature'],
      },
      {
        id: 'bris-16',
        priorite: 16,
        type_bris: 'joint_universel_arbre_transmission',
        description: 'Vibrations, à-coups, perte de traction',
        repair: 'Remplacement du croisillon (joint universel) et remontage arbre',
        temps_h: 3.0,
        bom: ['joint_universel_croisillon', 'circlips', 'graisse_joint'],
      },
      {
        id: 'bris-17',
        priorite: 17,
        type_bris: 'defaut_systeme_def_fap',
        description: 'Mode dégradé, voyants moteur, système antipollution',
        repair: 'Diagnostic, régénération forcée ou remplacement FAP/capteurs/def_pompe',
        temps_h: 4.0,
        bom: ['liquide_def_uree', 'filtre_particules_fap', 'capteurs_nox_ou_pression', 'joints_ligne_echappement'],
      },
      {
        id: 'bris-18',
        priorite: 18,
        type_bris: 'defaut_abs',
        description: 'Voyant ABS allumé, système antiblocage inactif',
        repair: 'Diagnostic, nettoyage ou remplacement de capteur ABS/cablage',
        temps_h: 2.0,
        bom: ['capteur_abs_roue', 'cablage_abs', 'connecteurs_electriques'],
      },
      {
        id: 'bris-19',
        priorite: 19,
        type_bris: 'durite_suralimentation_fendue',
        description: 'Perte de puissance, sifflement à l’accélération',
        repair: 'Remplacement de la durite de turbo et des colliers',
        temps_h: 1.0,
        bom: ['durite_suralimentation', 'colliers_renforces_turbo'],
      },
      {
        id: 'bris-20',
        priorite: 20,
        type_bris: 'turbo_defectueux',
        description: 'Perte de puissance, fumée, surconsommation d’huile',
        repair: 'Remplacement du turbocompresseur, joints, huile et filtre',
        temps_h: 8.0,
        bom: ['turbocompresseur', 'kit_joints_turbo', 'huile_moteur', 'filtre_a_huile'],
      },
      {
        id: 'bris-21',
        priorite: 21,
        type_bris: 'compresseur_air_defectueux',
        description: 'Pas de montée de pression d’air, freins de parking restent serrés',
        repair: 'Remplacement du compresseur d’air et cartouche dessiccateur',
        temps_h: 4.0,
        bom: ['compresseur_air', 'joints_compresseur', 'cartouche_dessiccateur'],
      },
      {
        id: 'bris-22',
        priorite: 22,
        type_bris: 'grosse_fuite_huile_moteur',
        description: 'Perte importante d’huile, voyant pression huile',
        repair: 'Remplacement du joint ou composant fuyant, remplissage huile',
        temps_h: 5.0,
        bom: ['joint_carter_ou_joint_spi', 'huile_moteur', 'filtre_a_huile', 'durite_huile_ou_radiateur_huile'],
      },
      {
        id: 'bris-23',
        priorite: 23,
        type_bris: 'rotule_ou_barre_direction_cassee',
        description: 'Perte partielle ou totale de direction',
        repair: 'Remplacement de la pièce de direction et réglage de parallélisme',
        temps_h: 6.0,
        bom: ['rotule_direction_ou_barre_direction', 'boulons_et_ecrous_neufs', 'graisse_rotule'],
      },
      {
        id: 'bris-24',
        priorite: 24,
        type_bris: 'joint_culasse_brule',
        description: 'Fumée blanche, mélange des fluides, surchauffe chronique',
        repair: 'Dépose culasse, remplacement joint de culasse et joints haut moteur',
        temps_h: 15.0,
        bom: ['joint_de_culasse', 'boulons_de_culasse', 'kit_joints_haut_moteur', 'huile_moteur', 'filtre_a_huile', 'liquide_refroidissement'],
      },
    ];

    await db.insert(schema.problemCatalog).values(
      problems.map((p) => ({
        id: p.id,
        typeBris: p.type_bris,
        description: p.description,
        repair: p.repair,
        tempsHeures: p.temps_h,
        bom: p.bom,
        priorite: p.priorite,
        active: true,
      })),
    );
    console.info(`✅ Problem catalog seeded (${problems.length} entries)`);
  }

  console.info('ℹ️  No intervention types seeded (will be defined later)');

  console.info('✨ Database seeding completed (no users/incidents inserted).');
}

seed()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(() => {
    client.close();
  });
