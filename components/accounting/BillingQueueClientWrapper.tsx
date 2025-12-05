/**
 * BillingQueueClientWrapper
 * 
 * Wrapper client component pour BillingQueueClient
 * Nécessaire car accounting/page.tsx est un server component
 */

'use client';

import { BillingQueueClient } from './BillingQueueClient';

export function BillingQueueClientWrapper() {
  return <BillingQueueClient />;
}
