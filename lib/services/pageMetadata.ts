import type { Metadata } from 'next';
import { cache } from 'react';
import { db } from '@/lib/db';
import { pageMetadata } from '@/db/schema';
import { eq } from 'drizzle-orm';

interface StoredMetadata {
  title: string;
  description?: string | null;
  ogTitle?: string | null;
  ogDescription?: string | null;
  ogImage?: string | null;
  twitterTitle?: string | null;
  twitterDescription?: string | null;
  twitterImage?: string | null;
}

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL ||
  process.env.BETTER_AUTH_URL ||
  'https://mad-services.localhost';

const FALLBACK_METADATA: Record<string, StoredMetadata> = {
  '/dashboard': {
    title: 'Tableau de bord | MAD Services CRM',
    description: 'Vue d’ensemble en temps réel des opérations MAD Services.',
  },
  '/dispatcher': {
    title: 'Console Dispatch | MAD Services CRM',
    description:
      'Centralise les incidents, assignations et communications avec les équipes terrain.',
  },
  '/tech': {
    title: 'Interface Tech | MAD Services CRM',
    description: 'Interface mobile pour capturer les preuves et clôturer les interventions.',
  },
  '/scheduler': {
    title: 'Calendrier des équipes | MAD Services CRM',
    description: 'Planification des quarts par succursale avec suivi des disponibilités.',
  },
  '/map': {
    title: 'Carte temps réel | MAD Services CRM',
    description: 'Suivi géospatial des techniciens en service et des incidents actifs.',
  },
  '/super-admin': {
    title: 'Console Super Admin | MAD Services CRM',
    description: 'Administration centrale des comptes, succursales et paramètres.',
  },
  '/login': {
    title: 'Connexion | MAD Services CRM',
    description: 'Authentifiez-vous pour accéder aux outils MAD Services.',
  },
  '/signup': {
    title: 'Créer un compte | MAD Services CRM',
    description: 'Inscrivez-vous pour rejoindre la plateforme et collaborer sur les incidents.',
  },
  '/test-capture': {
    title: 'Outils test média | MAD Services CRM',
    description: 'Zone de test pour la capture photo, vidéo et audio.',
  },
};

const getStoredMetadata = cache(async (route: string) => {
  const rows = await db
    .select()
    .from(pageMetadata)
    .where(eq(pageMetadata.route, route))
    .limit(1);
  return rows[0] ?? null;
});

function buildMetadataFromRecord(route: string, record: StoredMetadata): Metadata {
  const ogTitle = record.ogTitle || record.title;
  const ogDescription = record.ogDescription || record.description || undefined;
  const twitterTitle = record.twitterTitle || record.title;
  const twitterDescription = record.twitterDescription || record.description || undefined;

  return {
    title: record.title,
    description: record.description || undefined,
    openGraph: {
      title: ogTitle || undefined,
      description: ogDescription,
      url: `${SITE_URL}${route}`,
      siteName: 'MAD Services CRM',
      images: record.ogImage ? [{ url: record.ogImage }] : undefined,
    },
    twitter: {
      card: record.twitterImage ? 'summary_large_image' : 'summary',
      title: twitterTitle || undefined,
      description: twitterDescription,
      images: record.twitterImage ? [record.twitterImage] : undefined,
    },
  };
}

export async function buildRouteMetadata(route: string): Promise<Metadata> {
  const stored = await getStoredMetadata(route);
  if (stored) {
    return buildMetadataFromRecord(route, stored);
  }
  const fallback = FALLBACK_METADATA[route];
  if (fallback) {
    return buildMetadataFromRecord(route, fallback);
  }
  return {
    title: 'MAD Services CRM',
    description: 'Gestion opérationnelle des interventions MAD Services.',
    openGraph: {
      title: 'MAD Services CRM',
      description: 'Gestion opérationnelle des interventions MAD Services.',
      url: SITE_URL,
      siteName: 'MAD Services CRM',
    },
    twitter: {
      card: 'summary',
      title: 'MAD Services CRM',
      description: 'Gestion opérationnelle des interventions MAD Services.',
    },
  };
}
