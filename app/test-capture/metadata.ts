import type { Metadata } from 'next';
import { buildRouteMetadata } from '@/lib/services/pageMetadata';

export async function generateMetadata(): Promise<Metadata> {
  return buildRouteMetadata('/test-capture');
}
