import type { NextRequest } from 'next/server';
import { auth } from '@/lib/auth';

export class UnauthorizedError extends Error {
  constructor(message = 'Unauthorized') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

/**
 * Retrieves the authenticated session for a Next.js route handler.
 * Throws when the caller is not authenticated.
 */
export async function requireSession(request: NextRequest) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session) {
    throw new UnauthorizedError();
  }

  return session;
}
